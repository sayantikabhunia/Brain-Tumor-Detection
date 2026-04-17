"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from api.views import (
    RegisterView, LoginView, LogoutView, MeView,
    RunPipelineView,
    ScanListView, ScanDetailView,
)

auth_patterns = [
    path('register/', RegisterView.as_view(),  name='register'),
    path('login/',    LoginView.as_view(),      name='login'),
    path('logout/',   LogoutView.as_view(),     name='logout'),
    path('me/',       MeView.as_view(),         name='me'),
]

inference_patterns = [
    path('run/', RunPipelineView.as_view(), name='run-pipeline'),
]

scan_patterns = [
    path('',        ScanListView.as_view(),   name='scan-list'),
    path('<int:pk>/', ScanDetailView.as_view(), name='scan-detail'),
]

urlpatterns = [
    path('admin/',              admin.site.urls),
    path('api/auth/',           include(auth_patterns)),
    path('api/inference/',      include(inference_patterns)),
    path('api/scans/',          include(scan_patterns)),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)