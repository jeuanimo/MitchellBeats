from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Beat, Comment, DAWProject, License, Like, Message, Notification, Order
from .utils import get_signed_media_url

User = get_user_model()


class BeatSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    file_url = serializers.SerializerMethodField()
    cover_art_url = serializers.SerializerMethodField()

    class Meta:
        model = Beat
        fields = [
            "id",
            "owner",
            "owner_username",
            "title",
            "bpm",
            "musical_key",
            "genre",
            "price",
            "file",
            "cover_art",
            "file_url",
            "cover_art_url",
            "is_published",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "owner", "owner_username", "created_at", "updated_at", "file_url", "cover_art_url"]

    def get_file_url(self, obj):
        return get_signed_media_url(obj.file.name if obj.file else None)

    def get_cover_art_url(self, obj):
        return get_signed_media_url(obj.cover_art.name if obj.cover_art else None)


class LicenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = License
        fields = ["id", "beat", "tier", "price", "terms"]
        read_only_fields = ["id"]


class OrderSerializer(serializers.ModelSerializer):
    buyer_username = serializers.CharField(source="buyer.username", read_only=True)
    seller_username = serializers.CharField(source="seller.username", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "buyer",
            "buyer_username",
            "seller",
            "seller_username",
            "beat",
            "license",
            "amount",
            "currency",
            "platform_fee_amount",
            "seller_payout_amount",
            "status",
            "stripe_checkout_session_id",
            "stripe_payment_intent_id",
            "paid_at",
            "download_count",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "buyer",
            "buyer_username",
            "seller",
            "seller_username",
            "amount",
            "currency",
            "platform_fee_amount",
            "seller_payout_amount",
            "status",
            "stripe_checkout_session_id",
            "stripe_payment_intent_id",
            "paid_at",
            "download_count",
            "created_at",
        ]


class CommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Comment
        fields = ["id", "beat", "user", "username", "content", "created_at"]
        read_only_fields = ["id", "user", "username", "created_at"]


class LikeSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Like
        fields = ["id", "beat", "user", "username", "created_at"]
        read_only_fields = ["id", "user", "username", "created_at"]


class MessageSerializer(serializers.ModelSerializer):
    sender_username = serializers.CharField(source="sender.username", read_only=True)
    recipient_username = serializers.CharField(source="recipient.username", read_only=True)

    class Meta:
        model = Message
        fields = [
            "id",
            "sender",
            "sender_username",
            "recipient",
            "recipient_username",
            "content",
            "is_read",
            "created_at",
        ]
        read_only_fields = ["id", "sender", "sender_username", "created_at"]


class NotificationSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source="actor.username", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "user", "actor", "actor_username", "kind", "message", "is_read", "created_at"]
        read_only_fields = ["id", "user", "actor", "actor_username", "created_at"]


class DAWProjectSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    zip_url = serializers.SerializerMethodField()

    class Meta:
        model = DAWProject
        fields = [
            "id",
            "owner",
            "owner_username",
            "title",
            "description",
            "daw_type",
            "project_zip",
            "zip_url",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "owner", "owner_username", "zip_url", "created_at", "updated_at"]

    def get_zip_url(self, obj):
        return get_signed_media_url(obj.project_zip.name if obj.project_zip else None)
