from django.contrib.auth.models import User
from django.db import models


class Scan(models.Model):
    """Stores one MRI inference run for a user."""

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('done', 'Done'),
        ('error', 'Error'),
    ]

    CLASS_CHOICES = [
        ('glioma', 'Glioma'),
        ('meningioma', 'Meningioma'),
        ('pituitary', 'Pituitary'),
        ('no_tumor', 'No Tumor'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='scans')
    original_filename = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    image = models.ImageField(upload_to='scans/original/')
    pred_mask = models.ImageField(upload_to='scans/masks/', blank=True, null=True)
    gradcam = models.ImageField(upload_to='scans/gradcam/', blank=True, null=True)
    mask_overlay = models.ImageField(upload_to='scans/overlays/', blank=True, null=True)
    gradcam_overlay = models.ImageField(upload_to='scans/overlays/', blank=True, null=True)

    predicted_class = models.CharField(max_length=20, choices=CLASS_CHOICES, blank=True)
    confidence = models.FloatField(null=True, blank=True)
    tumor_detected = models.BooleanField(null=True, blank=True)
    dice_score = models.FloatField(null=True, blank=True)
    iou = models.FloatField(null=True, blank=True)
    error_message = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Scan #{self.id} - {self.user.username} - {self.predicted_class or self.status}"
