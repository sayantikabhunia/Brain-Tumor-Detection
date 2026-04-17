from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Scan',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('original_filename', models.CharField(blank=True, max_length=255)),
                ('status', models.CharField(choices=[('pending', 'Pending'), ('processing', 'Processing'), ('done', 'Done'), ('error', 'Error')], default='pending', max_length=20)),
                ('image', models.ImageField(upload_to='scans/original/')),
                ('pred_mask', models.ImageField(blank=True, null=True, upload_to='scans/masks/')),
                ('gradcam', models.ImageField(blank=True, null=True, upload_to='scans/gradcam/')),
                ('mask_overlay', models.ImageField(blank=True, null=True, upload_to='scans/overlays/')),
                ('gradcam_overlay', models.ImageField(blank=True, null=True, upload_to='scans/overlays/')),
                ('predicted_class', models.CharField(blank=True, choices=[('glioma', 'Glioma'), ('meningioma', 'Meningioma'), ('pituitary', 'Pituitary'), ('no_tumor', 'No Tumor')], max_length=20)),
                ('confidence', models.FloatField(blank=True, null=True)),
                ('tumor_detected', models.BooleanField(blank=True, null=True)),
                ('dice_score', models.FloatField(blank=True, null=True)),
                ('iou', models.FloatField(blank=True, null=True)),
                ('error_message', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='scans', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
    ]
