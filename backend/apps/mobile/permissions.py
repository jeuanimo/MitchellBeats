"""
Mobile-specific permission classes.
Most permissions are now in apps.common.permissions; mobile-only ones remain here.
"""
from rest_framework import permissions
from apps.common.permissions import IsOwnerOrReadOnly


class IsMobileUser(permissions.BasePermission):
    """
    Allow any authenticated mobile user.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)


class IsOwner(permissions.BasePermission):
    """
    Allow only the owner to access.
    """
    def has_object_permission(self, request, view, obj):
        owner = getattr(obj, "owner", None) or getattr(obj, "user", None)
        return owner == request.user


class CanMessageUser(permissions.BasePermission):
    """
    Allow authenticated users to message each other.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)
    
    def has_object_permission(self, request, view, obj):
        return request.user in (obj.sender, obj.recipient)


class CanAccessNotifications(permissions.BasePermission):
    """
    Allow users to only access their own notifications.
    """
    def has_object_permission(self, request, view, obj):
        return obj.user == request.user


__all__ = [
    "IsMobileUser",
    "IsOwner",
    "CanMessageUser",
    "CanAccessNotifications",
    "IsOwnerOrReadOnly",  # Re-exported from common
]
