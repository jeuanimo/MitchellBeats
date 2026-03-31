from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    DAWProjectViewSet,
    ProjectCollaboratorViewSet,
    ProjectVersionViewSet,
)

router = DefaultRouter()
router.register("projects", DAWProjectViewSet, basename="daw-project")

# Manual nested routes — avoids an extra dependency (drf-nested-routers)
version_list = ProjectVersionViewSet.as_view({"get": "list", "post": "create"})
version_detail = ProjectVersionViewSet.as_view({"get": "retrieve"})
version_download = ProjectVersionViewSet.as_view({"get": "download"})
version_diff = ProjectVersionViewSet.as_view({"get": "diff"})

collab_list = ProjectCollaboratorViewSet.as_view({"get": "list", "post": "create"})
collab_detail = ProjectCollaboratorViewSet.as_view(
    {"get": "retrieve", "patch": "partial_update", "delete": "destroy"}
)

urlpatterns = [
    path("", include(router.urls)),
    # Versions
    path(
        "projects/<int:project_pk>/versions/",
        version_list,
        name="daw-version-list",
    ),
    path(
        "projects/<int:project_pk>/versions/diff/",
        version_diff,
        name="daw-version-diff",
    ),
    path(
        "projects/<int:project_pk>/versions/<int:pk>/",
        version_detail,
        name="daw-version-detail",
    ),
    path(
        "projects/<int:project_pk>/versions/<int:pk>/download/",
        version_download,
        name="daw-version-download",
    ),
    # Collaborators
    path(
        "projects/<int:project_pk>/collaborators/",
        collab_list,
        name="daw-collaborator-list",
    ),
    path(
        "projects/<int:project_pk>/collaborators/<int:pk>/",
        collab_detail,
        name="daw-collaborator-detail",
    ),
]
