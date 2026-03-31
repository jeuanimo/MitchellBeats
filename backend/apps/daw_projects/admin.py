from django.contrib import admin

from .models import DAWProject, ProjectCollaborator, ProjectVersion


@admin.register(DAWProject)
class DAWProjectAdmin(admin.ModelAdmin):
    list_display = ["title", "owner", "daw_type", "is_public", "version_count", "updated_at"]
    list_filter = ["daw_type", "is_public"]
    search_fields = ["title", "owner__username"]
    readonly_fields = ["created_at", "updated_at"]

    def version_count(self, obj):
        return obj.versions.count()

    version_count.short_description = "Versions"


@admin.register(ProjectVersion)
class ProjectVersionAdmin(admin.ModelAdmin):
    list_display = [
        "project",
        "version_number",
        "original_filename",
        "file_size_mb",
        "virus_scan_status",
        "uploaded_by",
        "created_at",
    ]
    list_filter = ["virus_scan_status"]
    search_fields = ["project__title", "original_filename"]
    readonly_fields = ["version_number", "metadata", "virus_scan_result", "created_at"]

    def file_size_mb(self, obj):
        return f"{obj.file_size / (1024 * 1024):.2f} MB"

    file_size_mb.short_description = "Size"


@admin.register(ProjectCollaborator)
class ProjectCollaboratorAdmin(admin.ModelAdmin):
    list_display = ["project", "user", "role", "invited_by", "created_at"]
    list_filter = ["role"]
