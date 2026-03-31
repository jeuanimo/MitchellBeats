import uuid

from django.conf import settings
from django.db import models


def _version_upload_path(instance, filename):
    """Store versioned zips under daw_projects/<project_id>/versions/<uuid>.zip"""
    return f"daw_projects/{instance.project_id}/versions/{uuid.uuid4().hex}.zip"


class DAWProject(models.Model):
    class DAWType(models.TextChoices):
        FL_STUDIO = "fl_studio", "FL Studio"
        ABLETON = "ableton", "Ableton Live"
        LOGIC = "logic", "Logic Pro"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="owned_daw_projects",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    daw_type = models.CharField(max_length=20, choices=DAWType.choices)
    is_public = models.BooleanField(
        default=False,
        help_text="Public projects are visible to all authenticated users.",
    )
    # Optional link back to a Beat listing (e.g. the producer's published beat)
    beat = models.ForeignKey(
        "beats.Beat",
        on_delete=models.SET_NULL,
        related_name="daw_projects",
        null=True,
        blank=True,
        help_text="Optionally link this project to a Beat listing.",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.title} ({self.get_daw_type_display()})"

    @property
    def latest_version(self):
        return self.versions.order_by("-version_number").first()

    @property
    def version_count(self):
        return self.versions.count()


class ProjectVersion(models.Model):
    class ScanStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        CLEAN = "clean", "Clean"
        INFECTED = "infected", "Infected"
        SKIPPED = "skipped", "Skipped"
        ERROR = "error", "Error"

    project = models.ForeignKey(
        DAWProject, on_delete=models.CASCADE, related_name="versions"
    )
    version_number = models.PositiveIntegerField(editable=False)
    file = models.FileField(upload_to=_version_upload_path)
    file_size = models.PositiveBigIntegerField(
        default=0, help_text="File size in bytes."
    )
    original_filename = models.CharField(max_length=255)
    metadata = models.JSONField(
        default=dict,
        blank=True,
        help_text="Extracted DAW metadata (BPM, tracks, version, etc.).",
    )
    virus_scan_status = models.CharField(
        max_length=20,
        choices=ScanStatus.choices,
        default=ScanStatus.PENDING,
    )
    virus_scan_result = models.TextField(
        blank=True, help_text="Raw output from the virus scanner."
    )
    changelog = models.TextField(
        blank=True, help_text="What changed in this version."
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="uploaded_daw_versions",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-version_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["project", "version_number"],
                name="unique_daw_project_version",
            )
        ]

    def __str__(self):
        return f"{self.project.title} v{self.version_number}"

    def save(self, *args, **kwargs):
        if not self.pk:
            # Auto-assign next version number (per project)
            last = self.project.versions.order_by("-version_number").first()
            self.version_number = (last.version_number + 1) if last else 1
        super().save(*args, **kwargs)


class ProjectCollaborator(models.Model):
    """
    Future collaboration support.
    Grants named roles to non-owner users on a project.
    """

    class Role(models.TextChoices):
        VIEWER = "viewer", "Viewer"
        EDITOR = "editor", "Editor"
        ADMIN = "admin", "Admin"

    project = models.ForeignKey(
        DAWProject, on_delete=models.CASCADE, related_name="collaborators"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="collaborated_daw_projects",
    )
    role = models.CharField(
        max_length=20, choices=Role.choices, default=Role.VIEWER
    )
    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="daw_invites_sent",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["project", "user"], name="unique_daw_project_collaborator"
            )
        ]

    def __str__(self):
        return f"{self.user} → {self.project.title} ({self.role})"
