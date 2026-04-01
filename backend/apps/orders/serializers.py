from rest_framework import serializers

from apps.catalog.models import Beat
from apps.licenses.models import LicenseType

from .models import Order, OrderItem


class CheckoutSerializer(serializers.Serializer):
    """
    Validates beat slug and license code for checkout.
    Ensures beat exists, license is valid, and user isn't buying their own beat.
    """
    beat_slug = serializers.SlugField()
    license_code = serializers.SlugField()

    def validate_beat_slug(self, value):
        """Ensure beat slug is provided."""
        if not value:
            raise serializers.ValidationError("Beat slug is required.")
        return value

    def validate_license_code(self, value):
        """Ensure license code is provided."""
        if not value:
            raise serializers.ValidationError("License code is required.")
        return value

    def validate(self, attrs):
        """Cross-field validation for beat and license availability."""
        beat = Beat.objects.filter(slug=attrs["beat_slug"], is_active=True).select_related("producer").first()
        if not beat:
            raise serializers.ValidationError(
                {"beat_slug": "Beat not found or is no longer available."}
            )

        license_type = LicenseType.objects.filter(code=attrs["license_code"], is_active=True).first()
        if not license_type:
            raise serializers.ValidationError(
                {"license_code": "License type not found or is no longer available."}
            )

        user = self.context.get("request").user if self.context.get("request") else None
        if not user or not user.is_authenticated:
            raise serializers.ValidationError("Authentication required to purchase.")

        if user == beat.producer:
            raise serializers.ValidationError(
                {"beat_slug": "Producers cannot purchase their own beats."}
            )

        attrs["beat"] = beat
        attrs["license_type"] = license_type
        return attrs


class OrderItemSerializer(serializers.ModelSerializer):
    """Serializer for order line items with beat and license details."""
    beat_title = serializers.CharField(source="beat.title", read_only=True)
    license_name = serializers.CharField(source="license_type.name", read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "beat", "beat_title", "license_type", "license_name", "unit_price", "created_at"]
        read_only_fields = ["id", "beat", "beat_title", "license_type", "license_name", "unit_price", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    """Serializer for orders with nested items."""
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ["id", "buyer", "status", "total_amount", "external_checkout_id", "created_at", "items"]
        read_only_fields = ["id", "buyer", "status", "total_amount", "external_checkout_id", "created_at", "items"]
