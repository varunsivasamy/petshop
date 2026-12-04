"""
URL configuration for petshop_backend project.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView

urlpatterns = [
    path('admin/', admin.site.urls),

    # OpenAPI 3 Schema & Swagger UI
    path('api/pet-adoption/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/pet-adoption/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/pet-adoption/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # Pet Adoption Domain REST APIs
    path('api/pet-adoption/auth/', include('accounts.urls')),
    path('api/pet-adoption/pets/', include('pets.urls')),
    path('api/pet-adoption/adoptions/', include('orders.urls')),
    path('api/pet-adoption/analytics/', include('analytics.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
