from rest_framework import serializers

from .models import LicenseType


class LicenseTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = LicenseType
        fields = ["id", "name", "code", "description", "price_multiplier", "fixed_price", "is_active"]
