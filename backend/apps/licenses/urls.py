from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import LicenseTypeViewSet

router = DefaultRouter()
router.register("types", LicenseTypeViewSet, basename="license-type")

urlpatterns = [
    path("", include(router.urls)),
]
