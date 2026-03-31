from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.beats.models import Beat

User = get_user_model()


class AdminUserSerializer(serializers.ModelSerializer):
    beats_count = serializers.IntegerField(read_only=True)
    total_sales = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "role",
            "is_active",
            "is_staff",
            "date_joined",
            "beats_count",
            "total_sales",
        ]


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["role", "is_active", "is_staff"]


class ModerationBeatSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    orders_count = serializers.IntegerField(read_only=True)
    paid_sales = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Beat
        fields = [
            "id",
            "owner",
            "owner_username",
            "title",
            "genre",
            "bpm",
            "price",
            "is_published",
            "created_at",
            "orders_count",
            "paid_sales",
        ]


class BeatModerationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Beat
        fields = ["is_published"]
