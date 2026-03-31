"""Mobile API serializers optimized for small response payloads."""

from rest_framework import serializers

from apps.beats.models import Beat, Like, Message, Notification, Order
from apps.users.models import Follow, User


class CompactUserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ("id", "username", "avatar_url")

    def get_avatar_url(self, obj):
        profile = getattr(obj, "profile", None)
        if profile and profile.avatar:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(profile.avatar.url)
            return profile.avatar.url
        return None


class ExpandedUserSerializer(serializers.ModelSerializer):
    bio = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    primary_genre = serializers.SerializerMethodField()
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    beats_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "bio",
            "avatar_url",
            "primary_genre",
            "followers_count",
            "following_count",
            "beats_count",
            "is_following",
            "date_joined",
        )

    def get_bio(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.bio if profile else ""

    def get_avatar_url(self, obj):
        profile = getattr(obj, "profile", None)
        if profile and profile.avatar:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(profile.avatar.url)
            return profile.avatar.url
        return None

    def get_primary_genre(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.primary_genre if profile else ""

    def get_followers_count(self, obj):
        return obj.follower_relationships.count()

    def get_following_count(self, obj):
        return obj.following_relationships.count()

    def get_beats_count(self, obj):
        return obj.beats.filter(is_published=True).count()

    def get_is_following(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return Follow.objects.filter(follower=request.user, following=obj).exists()
        return False


class CompactBeatSerializer(serializers.ModelSerializer):
    owner = CompactUserSerializer(read_only=True)
    cover_art_url = serializers.SerializerMethodField()
    likes_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Beat
        fields = ("id", "title", "owner", "bpm", "musical_key", "genre", "cover_art_url", "price", "likes_count")

    def get_cover_art_url(self, obj):
        if obj.cover_art:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(obj.cover_art.url)
            return obj.cover_art.url
        return None


class ExpandedBeatSerializer(serializers.ModelSerializer):
    owner = ExpandedUserSerializer(read_only=True)
    file_url = serializers.SerializerMethodField()
    cover_art_url = serializers.SerializerMethodField()
    likes_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    has_purchased = serializers.SerializerMethodField()

    class Meta:
        model = Beat
        fields = (
            "id",
            "title",
            "owner",
            "bpm",
            "musical_key",
            "genre",
            "price",
            "file_url",
            "cover_art_url",
            "is_published",
            "likes_count",
            "is_liked",
            "has_purchased",
            "created_at",
            "updated_at",
        )

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None

    def get_cover_art_url(self, obj):
        if obj.cover_art:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(obj.cover_art.url)
            return obj.cover_art.url
        return None

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_is_liked(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, beat=obj).exists()
        return False

    def get_has_purchased(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return Order.objects.filter(buyer=request.user, beat=obj, status=Order.Status.PAID).exists()
        return False


class CreateBeatSerializer(serializers.ModelSerializer):
    class Meta:
        model = Beat
        fields = ("title", "bpm", "musical_key", "genre", "price", "file", "cover_art", "is_published")


class OrderSerializer(serializers.ModelSerializer):
    buyer = CompactUserSerializer(read_only=True)
    seller = CompactUserSerializer(read_only=True)
    beat = CompactBeatSerializer(read_only=True)
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = (
            "id",
            "buyer",
            "seller",
            "beat",
            "license",
            "amount",
            "currency",
            "status",
            "paid_at",
            "download_url",
            "created_at",
        )

    def get_download_url(self, obj):
        if obj.beat.file and obj.status == Order.Status.PAID:
            return "/api/mobile/v1/beats/{0}/download/?order={1}".format(obj.beat.id, obj.id)
        return None


class MessageSerializer(serializers.ModelSerializer):
    sender = CompactUserSerializer(read_only=True)
    recipient = CompactUserSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ("id", "sender", "recipient", "content", "is_read", "created_at")
        read_only_fields = ("sender", "created_at")


class NotificationSerializer(serializers.ModelSerializer):
    actor = CompactUserSerializer(read_only=True)

    class Meta:
        model = Notification
        fields = ("id", "actor", "kind", "message", "is_read", "created_at")
        read_only_fields = ("created_at",)


class MessageThreadSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ("id", "other_user", "last_message", "unread_count", "created_at")

    def get_other_user(self, obj):
        request = self.context.get("request")
        other = obj.recipient if obj.sender == request.user else obj.sender
        return CompactUserSerializer(other, context=self.context).data

    def get_last_message(self, obj):
        return {"content": obj.content, "created_at": obj.created_at}

    def get_unread_count(self, obj):
        request = self.context.get("request")
        other = obj.recipient if obj.sender == request.user else obj.sender
        return Message.objects.filter(sender=other, recipient=request.user, is_read=False).count()
