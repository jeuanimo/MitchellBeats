# Permissions are now centralized in apps.common.permissions
# Import from there to avoid duplication
from apps.common.permissions import (
    IsProjectOwner,
    IsProjectOwnerOrReadAccess,
    CanUploadVersion,
)

__all__ = [
    "IsProjectOwner",
    "IsProjectOwnerOrReadAccess",
    "CanUploadVersion",
]
