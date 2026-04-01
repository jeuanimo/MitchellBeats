from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from .models import LicenseType
from .serializers import LicenseTypeSerializer


class LicenseTypeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = LicenseType.objects.filter(is_active=True).order_by("name")
    serializer_class = LicenseTypeSerializer
    permission_classes = [AllowAny]
