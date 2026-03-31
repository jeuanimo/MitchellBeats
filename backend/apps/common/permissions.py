"""
Shared permission classes used across all apps.
Centralizes common authorization patterns to avoid duplication.
"""
from rest_framework import permissions


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Allow owner/creator to edit; allow read-only access to anyone.
    
    Checks:
    - `owner_id` attribute (for Beat, DAWProject, etc.)
    - `user_id` attribute (for Comment, Like, etc.)
    
    Falls back to object attribute if no _id variant exists.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        # Try _id variant first (more efficient, avoids object dereference)
        for field in ["owner_id", "user_id"]:
            owner_id = getattr(obj, field, None)
            if owner_id is not None:
                return owner_id == request.user.id

        # Fallback to object attributes
        for field in ["owner", "user"]:
            owner = getattr(obj, field, None)
            if owner is not None:
                return owner == request.user

        return False


class IsMessageParticipant(permissions.BasePermission):
    """
    Allow sender or recipient of a message to access/modify it.
    Used for Message viewset.
    """

    def has_object_permission(self, request, view, obj):
        return request.user.id in [obj.sender_id, obj.recipient_id]


class IsProjectOwner(permissions.BasePermission):
    """Full write access only for the project owner (DAWProject)."""

    def has_object_permission(self, request, view, obj):
        return obj.owner == request.user


class IsProjectOwnerOrReadAccess(permissions.BasePermission):
    """
    Project owners can do anything.
    Others get read-only access.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.owner == request.user


class CanUploadVersion(permissions.BasePermission):
    """
    Allow uploads from the project owner or collaborators with
    "editor" or "admin" role (DAWProject).
    """

    def has_object_permission(self, request, view, obj):
        # obj is a DAWProject
        if obj.owner == request.user:
            return True
        return obj.collaborators.filter(
            user=request.user, role__in=["editor", "admin"]
        ).exists()


class IsSelfOrReadOnly(permissions.BasePermission):
    """
    Allow users to edit their own profile; allow read-only for others.
    Used for Profile viewset.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user_id == request.user.id
