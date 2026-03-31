from typing import Optional

from rest_framework import serializers

from .models import DAWProject, ProjectCollaborator, ProjectVersion


# ─────────────────────────────────────────────────────────────────────────────
# Version serializers
# ─────────────────────────────────────────────────────────────────────────────


class ProjectVersionSerializer(serializers.ModelSerializer):
    uploaded_by_username = serializers.CharField(
        source="uploaded_by.username", read_only=True
    )
    file_size_mb = serializers.SerializerMethodField()
    download_url = serializers.SerializerMethodField()

    class Meta:
        model = ProjectVersion
        fields = [
            "id",
            "version_number",
            "original_filename",
            "file_size",
            "file_size_mb",
            "metadata",
            "virus_scan_status",
            "virus_scan_result",
            "changelog",
            "uploaded_by",
            "uploaded_by_username",
            "created_at",
            "download_url",
        ]
        read_only_fields = fields

    def get_file_size_mb(self, obj) -> float:
        return round(obj.file_size / (1024 * 1024), 2)

    def get_download_url(self, obj) -> Optional[str]:
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(
                f"/api/daw/projects/{obj.project_id}/versions/{obj.pk}/download/"
            )
        return None


class ProjectVersionUploadSerializer(serializers.Serializer):
    """Used only for the multipart upload POST."""

    file = serializers.FileField(
        help_text="Zipped DAW project file (.zip).",
    )
    changelog = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
        help_text="Optional description of what changed in this version.",
    )


# ─────────────────────────────────────────────────────────────────────────────
# Project serializer
# ─────────────────────────────────────────────────────────────────────────────


class DAWProjectSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(source="owner.username", read_only=True)
    version_count = serializers.SerializerMethodField()
    latest_version = serializers.SerializerMethodField()

    class Meta:
        model = DAWProject
        fields = [
            "id",
            "owner",
            "owner_username",
            "title",
            "description",
            "daw_type",
            "is_public",
            "beat",
            "version_count",
            "latest_version",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "owner",
            "owner_username",
            "version_count",
            "latest_version",
            "created_at",
            "updated_at",
        ]

    def get_version_count(self, obj) -> int:
        return obj.versions.count()

    def get_latest_version(self, obj) -> Optional[dict]:
        lv = obj.versions.order_by("-version_number").first()
        if lv is None:
            return None
        return ProjectVersionSerializer(lv, context=self.context).data


# ─────────────────────────────────────────────────────────────────────────────
# Collaborator serializer
# ─────────────────────────────────────────────────────────────────────────────


class ProjectCollaboratorSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = ProjectCollaborator
        fields = ["id", "user", "username", "role", "invited_by", "created_at"]
        read_only_fields = ["id", "invited_by", "created_at"]


# ─────────────────────────────────────────────────────────────────────────────
# Version diff response (for documentation)
# ─────────────────────────────────────────────────────────────────────────────


class VersionDiffSerializer(serializers.Serializer):
    from_version = serializers.IntegerField()
    to_version = serializers.IntegerField()
    changes = serializers.DictField(
        child=serializers.DictField(),
        help_text='Keyed by metadata field; each value has "from" and "to" sub-keys.',
    )
    unchanged_keys = serializers.ListField(child=serializers.CharField())
