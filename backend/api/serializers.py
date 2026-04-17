from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Scan


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ['id', 'username', 'email']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=4)

    class Meta:
        model  = User
        fields = ['username', 'password', 'email']

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class ScanSerializer(serializers.ModelSerializer):
    image_url           = serializers.SerializerMethodField()
    mask_url            = serializers.SerializerMethodField()
    gradcam_url         = serializers.SerializerMethodField()
    mask_overlay_url    = serializers.SerializerMethodField()
    gradcam_overlay_url = serializers.SerializerMethodField()

    class Meta:
        model  = Scan
        fields = [
            'id', 'status', 'original_filename',
            'predicted_class', 'confidence', 'tumor_detected',
            'dice_score', 'iou', 'error_message',
            'image_url', 'mask_url', 'gradcam_url',
            'mask_overlay_url', 'gradcam_overlay_url',
            'created_at', 'updated_at',
        ]

    def _url(self, obj, field):
        f = getattr(obj, field)
        if f:
            return f.url
        return None

    def get_image_url(self, obj):           return self._url(obj, 'image')
    def get_mask_url(self, obj):            return self._url(obj, 'pred_mask')
    def get_gradcam_url(self, obj):         return self._url(obj, 'gradcam')
    def get_mask_overlay_url(self, obj):    return self._url(obj, 'mask_overlay')
    def get_gradcam_overlay_url(self, obj): return self._url(obj, 'gradcam_overlay')
