from rest_framework import serializers
from django.core.exceptions import ValidationError as DjangoValidationError

from .models import Beat, Genre, Tag


class GenreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Genre
        fields = ["id", "name", "slug"]


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "slug"]


class BeatListSerializer(serializers.ModelSerializer):
    producer_username = serializers.CharField(source="producer.username", read_only=True)
    genre_name = serializers.CharField(source="genre.name", read_only=True)

    class Meta:
        model = Beat
        fields = [
            "id",
            "title",
            "slug",
            "producer",
            "producer_username",
            "bpm",
            "musical_key",
            "genre",
            "genre_name",
            "price",
            "cover_image",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "slug", "producer", "producer_username", "created_at"]


class BeatDetailSerializer(BeatListSerializer):
    description = serializers.CharField()
    preview_file = serializers.FileField(allow_null=True)
    tags = TagSerializer(many=True, read_only=True)

    class Meta(BeatListSerializer.Meta):
        fields = BeatListSerializer.Meta.fields + ["description", "preview_file", "tags", "updated_at"]


class BeatCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating beats with validation.
    Enforces: title length, price range, BPM range, unique slug generation.
    """
    class Meta:
        model = Beat
        fields = [
            "title",
            "description",
            "bpm",
            "musical_key",
            "genre",
            "price",
            "preview_file",
            "cover_image",
            "is_active",
        ]

    def validate_title(self, value):
        """Ensure title is between 3 and 200 chars."""
        if not value or len(value.strip()) < 3:
            raise serializers.ValidationError("Title must be at least 3 characters long.")
        if len(value.strip()) > 200:
            raise serializers.ValidationError("Title cannot exceed 200 characters.")
        return value.strip()

    def validate_price(self, value):
        """Ensure price is non-negative and reasonable."""
        if value is None or value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        if value > 999:
            raise serializers.ValidationError("Price cannot exceed $999.")
        return value

    def validate_bpm(self, value):
        """Ensure BPM is in valid range."""
        if value is None or value < 1:
            raise serializers.ValidationError("BPM must be at least 1.")
        if value > 300:
            raise serializers.ValidationError("BPM cannot exceed 300.")
        return value

    def validate_musical_key(self, value):
        """Ensure musical key is provided."""
        if not value or len(value.strip()) == 0:
            raise serializers.ValidationError("Musical key is required.")
        return value.strip()

    def validate_description(self, value):
        """Ensure description doesn't exceed 5000 chars."""
        if value and len(value) > 5000:
            raise serializers.ValidationError("Description cannot exceed 5000 characters.")
        return value or ""


