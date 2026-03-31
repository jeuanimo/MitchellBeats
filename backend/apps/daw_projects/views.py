import os

from django.db import models as db_models
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.mixins import (
    CreateModelMixin,
    DestroyModelMixin,
    ListModelMixin,
    RetrieveModelMixin,
    UpdateModelMixin,
)
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet, ModelViewSet

from .models import DAWProject, ProjectCollaborator, ProjectVersion
from .permissions import CanUploadVersion, IsProjectOwner
from .serializers import (
    DAWProjectSerializer,
    ProjectCollaboratorSerializer,
    ProjectVersionSerializer,
    ProjectVersionUploadSerializer,
    VersionDiffSerializer,
)
from .utils.extractor import extract_metadata_from_zip
from .utils.security import run_virus_scan, validate_upload


# ─────────────────────────────────────────────────────────────────────────────
# DAWProject CRUD
# ─────────────────────────────────────────────────────────────────────────────


class DAWProjectViewSet(ModelViewSet):
    """
    CRUD for DAW projects.

    - Unauthenticated users see only public projects (read-only).
    - Authenticated users see their own projects + all public projects.
    - Mutations (update / delete) require ownership.
    """

    serializer_class = DAWProjectSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        qs = DAWProject.objects.select_related("owner")
        if user.is_authenticated:
            return qs.filter(
                db_models.Q(owner=user) | db_models.Q(is_public=True)
            ).order_by("-updated_at")
        return qs.filter(is_public=True).order_by("-updated_at")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def get_permissions(self):
        if self.action in ("update", "partial_update", "destroy"):
            return [IsAuthenticated(), IsProjectOwner()]
        return super().get_permissions()


# ─────────────────────────────────────────────────────────────────────────────
# Project versions — list / upload / retrieve / download / diff
# ─────────────────────────────────────────────────────────────────────────────


class ProjectVersionViewSet(
    ListModelMixin,
    RetrieveModelMixin,
    CreateModelMixin,
    GenericViewSet,
):
    """
    Versioned project files for a single DAWProject.

    Versions are immutable once created — there is no update or delete.
    """

    serializer_class = ProjectVersionSerializer
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]

    # ── helpers ───────────────────────────────────────────────────────────────

    def _get_project(self) -> DAWProject:
        user = self.request.user
        return get_object_or_404(
            DAWProject,
            db_models.Q(owner=user)
            | db_models.Q(is_public=True)
            | db_models.Q(collaborators__user=user),
            pk=self.kwargs["project_pk"],
        )

    def get_queryset(self):
        project = self._get_project()
        return ProjectVersion.objects.filter(project=project).select_related(
            "uploaded_by"
        )

    # ── upload (POST /versions/) ──────────────────────────────────────────────

    @extend_schema(
        request=ProjectVersionUploadSerializer,
        responses={201: ProjectVersionSerializer},
        summary="Upload a new project version",
        description=(
            "Accepts a multipart form with `file` (.zip) and optional `changelog`. "
            "The zip must contain the correct inner project file for the project's "
            "declared DAW type. A virus scan is performed before the file is accepted."
        ),
    )
    def create(self, request, *args, **kwargs):
        project = get_object_or_404(DAWProject, pk=self.kwargs["project_pk"])

        # Permission: owner or editor/admin collaborator
        check = CanUploadVersion()
        if not check.has_object_permission(request, None, project):
            raise PermissionDenied(
                "You do not have permission to upload to this project."
            )

        upload_ser = ProjectVersionUploadSerializer(data=request.data)
        upload_ser.is_valid(raise_exception=True)
        file = upload_ser.validated_data["file"]
        changelog = upload_ser.validated_data.get("changelog", "")

        # ── security: validate before writing ──────────────────────────────
        valid, err = validate_upload(file, project.daw_type)
        if not valid:
            return Response({"detail": err}, status=status.HTTP_400_BAD_REQUEST)

        # ── save version record (assigns version_number in model.save()) ────
        version = ProjectVersion(
            project=project,
            file=file,
            file_size=file.size or 0,
            original_filename=file.name,
            changelog=changelog,
            uploaded_by=request.user,
        )
        version.save()

        # ── virus scan (inline; move to Celery for production) ───────────────
        try:
            file_path = version.file.path
        except NotImplementedError:
            file_path = ""  # Remote storage (S3) — path not available

        scan_status, scan_result = run_virus_scan(file_path)
        version.virus_scan_status = scan_status
        version.virus_scan_result = scan_result

        if scan_status == "infected":
            try:
                version.file.delete(save=False)
            except Exception:
                pass
            version.delete()
            return Response(
                {"detail": f"Upload rejected — virus detected. {scan_result}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ── metadata extraction ──────────────────────────────────────────────
        if file_path and os.path.exists(file_path):
            version.metadata = extract_metadata_from_zip(file_path, project.daw_type)

        version.save(
            update_fields=["virus_scan_status", "virus_scan_result", "metadata"]
        )

        return Response(
            ProjectVersionSerializer(version, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    # ── download (GET /versions/<pk>/download/) ───────────────────────────────

    @extend_schema(
        summary="Download a specific project version",
        responses={(200, "application/zip"): bytes},
    )
    @action(detail=True, methods=["get"], url_path="download")
    def download(self, request, project_pk=None, pk=None):
        version = get_object_or_404(
            ProjectVersion, pk=pk, project__pk=project_pk
        )
        project = version.project
        user = request.user

        # Access: owner, any collaborator, or public project
        allowed = (
            project.owner == user
            or project.collaborators.filter(user=user).exists()
            or project.is_public
        )
        if not allowed:
            return Response(status=status.HTTP_404_NOT_FOUND)

        try:
            response = FileResponse(
                version.file.open("rb"),
                as_attachment=True,
                filename=version.original_filename,
                content_type="application/zip",
            )
            return response
        except (FileNotFoundError, OSError):
            return Response(
                {"detail": "File not found on storage."},
                status=status.HTTP_404_NOT_FOUND,
            )

    # ── metadata diff (GET /versions/diff/?from=1&to=2) ──────────────────────

    @extend_schema(
        summary="Diff metadata between two versions",
        parameters=[
            OpenApiParameter("from", int, description="Source version number"),
            OpenApiParameter("to", int, description="Target version number"),
        ],
        responses={200: VersionDiffSerializer},
    )
    @action(detail=False, methods=["get"], url_path="diff")
    def diff(self, request, project_pk=None):
        from_num = request.query_params.get("from")
        to_num = request.query_params.get("to")

        if not from_num or not to_num:
            return Response(
                {"detail": "'from' and 'to' query params are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        project = self._get_project()

        try:
            v_from = project.versions.get(version_number=int(from_num))
            v_to = project.versions.get(version_number=int(to_num))
        except ProjectVersion.DoesNotExist:
            return Response(
                {"detail": "One or both versions not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        def _diff(a: dict, b: dict) -> dict:
            all_keys = set(a) | set(b)
            return {
                k: {"from": a.get(k), "to": b.get(k)}
                for k in sorted(all_keys)
                if a.get(k) != b.get(k)
            }

        return Response(
            {
                "from_version": int(from_num),
                "to_version": int(to_num),
                "changes": _diff(v_from.metadata, v_to.metadata),
                "unchanged_keys": [
                    k
                    for k in sorted(set(v_from.metadata) & set(v_to.metadata))
                    if v_from.metadata[k] == v_to.metadata[k]
                ],
            }
        )


# ─────────────────────────────────────────────────────────────────────────────
# Collaborators
# ─────────────────────────────────────────────────────────────────────────────


class ProjectCollaboratorViewSet(
    ListModelMixin,
    RetrieveModelMixin,
    CreateModelMixin,
    UpdateModelMixin,
    DestroyModelMixin,
    GenericViewSet,
):
    """
    Manage collaborators on a project.

    Only the project owner can invite or remove collaborators.
    Collaborators can remove themselves.
    """

    serializer_class = ProjectCollaboratorSerializer
    permission_classes = [IsAuthenticated]

    def _get_project(self) -> DAWProject:
        return get_object_or_404(DAWProject, pk=self.kwargs["project_pk"])

    def get_queryset(self):
        project = self._get_project()
        user = self.request.user
        if project.owner == user:
            return project.collaborators.select_related("user", "invited_by")
        # Non-owners only see their own entry
        return project.collaborators.filter(user=user)

    def perform_create(self, serializer):
        project = self._get_project()
        if project.owner != self.request.user:
            raise PermissionDenied("Only the project owner can add collaborators.")
        serializer.save(project=project, invited_by=self.request.user)

    def perform_destroy(self, instance):
        project = instance.project
        user = self.request.user
        # Owner can remove anyone; a collaborator may remove themselves
        if project.owner != user and instance.user != user:
            raise PermissionDenied("You cannot remove this collaborator.")
        instance.delete()
