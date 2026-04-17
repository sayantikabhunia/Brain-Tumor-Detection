"""
Inference pipeline for brain tumor segmentation + classification.

The segmentation checkpoint in backend/models/Segmentation_model.pth was trained
with a custom ResUNet layout named with enc1..enc4/base/dec4..dec1/final_conv,
so the model definition here mirrors that checkpoint structure exactly.
"""
from io import BytesIO
import logging
import os

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
import torchvision.models as models
from django.conf import settings
from PIL import Image


IMG_SIZE = getattr(settings, 'IMG_SIZE', 256)
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
CLASS_NAMES = ['glioma', 'meningioma', 'no_tumor', 'pituitary']
SEG_DEBUG = os.environ.get('SEG_DEBUG', 'False') == 'True'

logger = logging.getLogger(__name__)


class ResidualConvBlock(nn.Module):
    def __init__(self, in_channels, out_channels, first_block=False):
        super().__init__()
        self.conv1 = nn.Conv2d(in_channels, out_channels, kernel_size=3, padding=1, bias=False)
        self.conv2 = nn.Conv2d(out_channels, out_channels, kernel_size=3, padding=1, bias=False)
        self.projectionConv = nn.Conv2d(in_channels, out_channels, kernel_size=1, bias=False)

        if first_block:
            self.bn = nn.BatchNorm2d(out_channels)
            self.bn1 = None
            self.bn2 = None
        else:
            self.bn1 = nn.BatchNorm2d(in_channels)
            self.bn2 = nn.BatchNorm2d(out_channels)
            self.bn = None

        self.relu = nn.ReLU(inplace=True)
        self.first_block = first_block

    def forward(self, x):
        residual = self.projectionConv(x)
        if self.first_block:
            x = self.conv1(x)
            x = self.bn(x)
            x = self.relu(x)
            x = self.conv2(x)
        else:
            x = self.bn1(x)
            x = self.relu(x)
            x = self.conv1(x)
            x = self.bn2(x)
            x = self.relu(x)
            x = self.conv2(x)
        x = x + residual
        return self.relu(x)


class DecoderBlock(nn.Module):
    def __init__(self, in_channels, out_channels):
        super().__init__()
        self.upconv = nn.ConvTranspose2d(in_channels, out_channels, kernel_size=2, stride=2)
        self.ConvBlock = ResidualConvBlock(out_channels * 2, out_channels, first_block=False)

    def forward(self, x, skip):
        x = self.upconv(x)
        if x.shape[-2:] != skip.shape[-2:]:
            x = F.interpolate(x, size=skip.shape[-2:], mode='bilinear', align_corners=False)
        x = torch.cat([x, skip], dim=1)
        return self.ConvBlock(x)


class CheckpointResUNet(nn.Module):
    def __init__(self, in_channels=1, out_channels=1):
        super().__init__()
        self.enc1 = ResidualConvBlock(in_channels, 64, first_block=True)
        self.enc2 = ResidualConvBlock(64, 128)
        self.enc3 = ResidualConvBlock(128, 256)
        self.enc4 = ResidualConvBlock(256, 512)
        self.base = ResidualConvBlock(512, 1024)

        self.pool = nn.MaxPool2d(kernel_size=2, stride=2)

        self.dec4 = DecoderBlock(1024, 512)
        self.dec3 = DecoderBlock(512, 256)
        self.dec2 = DecoderBlock(256, 128)
        self.dec1 = DecoderBlock(128, 64)
        self.final_conv = nn.Conv2d(64, out_channels, kernel_size=1, bias=False)

    def forward(self, x):
        e1 = self.enc1(x)
        e2 = self.enc2(self.pool(e1))
        e3 = self.enc3(self.pool(e2))
        e4 = self.enc4(self.pool(e3))
        b = self.base(self.pool(e4))

        d4 = self.dec4(b, e4)
        d3 = self.dec3(d4, e3)
        d2 = self.dec2(d3, e2)
        d1 = self.dec1(d2, e1)
        return self.final_conv(d1)


def _make_classifier(num_classes=4):
    model = models.resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model


_seg_model = None
_clf_model = None


def _extract_state_dict(state):
    if not isinstance(state, dict):
        return state
    for key in ('model_state_dict', 'state_dict'):
        if key in state:
            return state[key]
    return state


def _log_debug(message, **extra):
    if SEG_DEBUG:
        logger.warning("[seg-debug] %s | %s", message, extra)


def _load_seg():
    global _seg_model
    if _seg_model is not None:
        return _seg_model

    model = CheckpointResUNet(in_channels=1, out_channels=1).to(DEVICE)
    path = str(settings.SEG_MODEL_PATH)
    if os.path.exists(path):
        raw_state = torch.load(path, map_location=DEVICE, weights_only=False)
        state_dict = _extract_state_dict(raw_state)
        model.load_state_dict(state_dict)
        print(f"[inference] Loaded segmentation model from {path}")
        _log_debug(
            "segmentation model loaded",
            path=path,
            device=DEVICE,
            state_keys=len(state_dict),
        )
    else:
        print(f"[inference] WARNING: seg model not found at {path}. Using random weights.")
    model.eval()
    _seg_model = model
    return model


def _load_clf():
    global _clf_model
    if _clf_model is not None:
        return _clf_model

    model = _make_classifier(num_classes=len(CLASS_NAMES)).to(DEVICE)
    path = str(settings.CLF_MODEL_PATH)
    if os.path.exists(path):
        raw_state = torch.load(path, map_location=DEVICE, weights_only=False)
        state_dict = _extract_state_dict(raw_state)
        model.load_state_dict(state_dict)
        print(f"[inference] Loaded classification model from {path}")
    else:
        print(f"[inference] WARNING: clf model not found at {path}. Using random weights.")
    model.eval()
    _clf_model = model
    return model


class SegmentationGradCAM:
    def __init__(self, model, target_layer):
        self.model = model
        self.grads = None
        self.acts = None
        target_layer.register_forward_hook(self._save_acts)
        target_layer.register_full_backward_hook(self._save_grads)

    def _save_acts(self, _module, _inputs, output):
        self.acts = output

    def _save_grads(self, _module, _grad_input, grad_output):
        self.grads = grad_output[0]

    def generate(self, x):
        self.model.zero_grad(set_to_none=True)
        logits = self.model(x)
        score = logits.mean()
        score.backward()

        weights = self.grads.detach().mean(dim=(2, 3), keepdim=True)
        cam = (weights * self.acts.detach()).sum(dim=1).squeeze()
        cam = F.relu(cam)
        cam -= cam.min()
        cam /= (cam.max() + 1e-8)
        return cam.cpu().numpy()


def _preprocess_image(image_bytes: bytes) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """
    Mirror the resize preprocessing used during training:
    - decode upload
    - convert to grayscale
    - resize to IMG_SIZE with bilinear interpolation
    - apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
    """
    try:
        pil_img = Image.open(BytesIO(image_bytes))
    except Exception as exc:
        raise ValueError("Could not decode image. Upload a valid JPG/PNG.") from exc

    pil_img = pil_img.convert('L')
    pil_img = pil_img.resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR)

    img = np.array(pil_img, dtype=np.uint8)
    
    # Apply CLAHE for better contrast
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    img = clahe.apply(img)
    
    img_float = img.astype(np.float32)
    img_norm = img_float / 255.0
    _log_debug(
        "image preprocessed",
        shape=img.shape,
        dtype=str(img.dtype),
        pixel_min=int(img.min()),
        pixel_max=int(img.max()),
        pixel_mean=float(img.mean()),
        norm_mean=float(img_norm.mean()),
        norm_std=float(img_norm.std()),
    )
    return img, img_float, img_norm


def run_pipeline(image_bytes: bytes) -> dict:
    seg = _load_seg()
    clf = _load_clf()

    img, img_seg, img_norm = _preprocess_image(image_bytes)

    # The segmentation checkpoint responds correctly to raw resized intensities.
    x_seg = torch.from_numpy(img_seg[None, None]).float().to(DEVICE)
    with torch.no_grad():
        logit = seg(x_seg)
    mask_prob = torch.sigmoid(logit).squeeze().cpu().numpy()
    
    # Smooth probability map to reduce noise before thresholding
    mask_prob = cv2.GaussianBlur(mask_prob, (5, 5), 0)
    mask_bin = (mask_prob > 0.5).astype(np.uint8)
    
    # Post-processing: Remove noise and artifacts
    # Apply morphological opening to remove small dots
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    mask_bin = cv2.morphologyEx(mask_bin, cv2.MORPH_OPEN, kernel, iterations=1)
    
    # Apply morphological closing to fill small holes
    mask_bin = cv2.morphologyEx(mask_bin, cv2.MORPH_CLOSE, kernel, iterations=1)
    
    # Remove connected components smaller than threshold (noise)
    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(mask_bin, connectivity=8)
    min_area = 50  # Minimum pixels for a valid tumor region
    clean_mask = np.zeros_like(mask_bin)
    for i in range(1, num_labels):
        if stats[i, cv2.CC_STAT_AREA] > min_area:
            clean_mask[labels == i] = 1
    mask_bin = clean_mask.astype(np.uint8)
    
    tumor_detected = mask_bin.sum() > 0
    _log_debug(
        "segmentation output",
        logit_min=float(logit.min().item()),
        logit_max=float(logit.max().item()),
        logit_mean=float(logit.mean().item()),
        prob_min=float(mask_prob.min()),
        prob_max=float(mask_prob.max()),
        prob_mean=float(mask_prob.mean()),
        prob_q25=float(np.quantile(mask_prob, 0.25)),
        prob_q50=float(np.quantile(mask_prob, 0.50)),
        prob_q75=float(np.quantile(mask_prob, 0.75)),
        prob_q95=float(np.quantile(mask_prob, 0.95)),
        pixels_gt_05=int((mask_prob > 0.5).sum()),
        pixels_gt_03=int((mask_prob > 0.3).sum()),
        mask_pixels=int(mask_bin.sum()),
    )

    dice_score = None
    iou = None

    gcam = SegmentationGradCAM(seg, seg.enc4)
    x_cam = torch.from_numpy(img_seg[None, None]).float().to(DEVICE)
    x_cam.requires_grad_(True)
    cam_arr = gcam.generate(x_cam)
    cam_resized = cv2.resize(cam_arr, (IMG_SIZE, IMG_SIZE))
    cam_color = cv2.applyColorMap((cam_resized * 255).astype(np.uint8), cv2.COLORMAP_JET)

    stacked = np.stack([img_norm, mask_prob, cam_resized], axis=0)
    x_clf = torch.from_numpy(stacked[None]).float().to(DEVICE)
    with torch.no_grad():
        probs = F.softmax(clf(x_clf), dim=1).squeeze().cpu().numpy()

    pred_idx = int(probs.argmax())
    pred_class = CLASS_NAMES[pred_idx]
    confidence = float(probs[pred_idx])
    _log_debug(
        "classification output",
        pred_class=pred_class,
        confidence=confidence,
        class_probs={name: float(prob) for name, prob in zip(CLASS_NAMES, probs.tolist())},
    )

    def to_png(arr_uint8):
        ok, buf = cv2.imencode('.png', arr_uint8)
        if not ok:
            raise RuntimeError("PNG encode failed")
        return buf.tobytes()

    img_rgb = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    mask_u8 = (mask_bin * 255).astype(np.uint8)

    colored_mask = np.zeros_like(img_rgb)
    colored_mask[:, :, 1] = mask_u8
    mask_overlay = cv2.addWeighted(img_rgb, 1.0, colored_mask, 0.6, 0)
    gradcam_overlay = cv2.addWeighted(img_rgb, 0.5, cam_color, 0.5, 0)

    return {
        'pred_class': pred_class,
        'confidence': confidence,
        'tumor_detected': bool(tumor_detected),
        'dice_score': dice_score,
        'iou': iou,
        'input_resized': to_png(img),
        'pred_mask': to_png(mask_u8),
        'gradcam': to_png(cam_color),
        'mask_overlay': to_png(mask_overlay),
        'gradcam_overlay': to_png(gradcam_overlay),
    }
