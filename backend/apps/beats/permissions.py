# Permissions are now centralized in apps.common.permissions
# Import from there to avoid duplication
from apps.common.permissions import IsOwnerOrReadOnly, IsMessageParticipant

__all__ = ["IsOwnerOrReadOnly", "IsMessageParticipant"]
