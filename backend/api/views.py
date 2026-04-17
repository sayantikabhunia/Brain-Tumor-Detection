from django.shortcuts import render

# Create your views here.
import io
from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token

from .models import Scan
from .serializers import UserSerializer, RegisterSerializer, ScanSerializer
from inference.engine import run_pipeline


# ── Auth ──────────────────────────────────────────────────────────────────────
class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        if ser.is_valid():
            user  = ser.save()
            token = Token.objects.create(user=user)
            return Response({
                'token': token.key,
                'user':  UserSerializer(user).data,
            }, status=status.HTTP_201_CREATED)
        return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
        if not user.check_password(password):
            return Response({'detail': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({'token': token.key, 'user': UserSerializer(user).data})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        request.user.auth_token.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


# ── Inference ─────────────────────────────────────────────────────────────────
class RunPipelineView(APIView):
    """
    POST /api/inference/run/
    Accepts multipart/form-data with key 'image'.
    Runs the full pipeline synchronously and returns the scan result.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        img_file = request.FILES.get('image')
        if not img_file:
            return Response({'detail': 'No image provided.'}, status=status.HTTP_400_BAD_REQUEST)

        # Create scan record
        scan = Scan.objects.create(
            user=request.user,
            status='processing',
            original_filename=img_file.name,
            image=img_file,
        )

        try:
            # Read bytes for inference (file already saved to disk via ImageField)
            scan.image.seek(0)
            image_bytes = scan.image.read()

            result = run_pipeline(image_bytes)

            # Save generated images back to the scan
            def save_img(field_name, png_bytes, subdir):
                fname = f"scan_{scan.id}_{field_name}.png"
                getattr(scan, field_name).save(fname, ContentFile(png_bytes), save=False)

            save_img('pred_mask',       result['pred_mask'],       'masks')
            save_img('gradcam',         result['gradcam'],         'gradcam')
            save_img('mask_overlay',    result['mask_overlay'],    'overlays')
            save_img('gradcam_overlay', result['gradcam_overlay'], 'overlays')

            scan.predicted_class = result['pred_class']
            scan.confidence      = result['confidence']
            scan.tumor_detected  = result['tumor_detected']
            scan.dice_score      = result.get('dice_score')
            scan.iou             = result.get('iou')
            scan.status          = 'done'
            scan.save()

        except Exception as e:
            scan.status        = 'error'
            scan.error_message = str(e)
            scan.save()
            return Response({'detail': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        ser = ScanSerializer(scan, context={'request': request})
        return Response({'scan_id': scan.id, **ser.data}, status=status.HTTP_201_CREATED)


# ── Scans ─────────────────────────────────────────────────────────────────────
class ScanListView(generics.ListAPIView):
    """GET /api/scans/ — list all scans for current user."""
    serializer_class   = ScanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Scan.objects.filter(user=self.request.user)


class ScanDetailView(generics.RetrieveDestroyAPIView):
    """GET /api/scans/<id>/ and DELETE /api/scans/<id>/"""
    serializer_class   = ScanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Scan.objects.filter(user=self.request.user)