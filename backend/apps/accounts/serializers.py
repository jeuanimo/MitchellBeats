from rest_framework import serializers

from .models import AccountProfile


class AccountProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = AccountProfile
        fields = ["id", "username", "email", "role", "display_name", "created_at", "updated_at"]
        read_only_fields = ["id", "username", "email", "created_at", "updated_at"]
