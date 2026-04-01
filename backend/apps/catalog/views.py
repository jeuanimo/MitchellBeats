from django.shortcuts import get_object_or_404
from rest_framework import mixins, viewsets
from rest_framework.exceptions import PermissionDenied, NotFound
from rest_framework.permissions import AllowAny, IsAuthenticated

from apps.accounts.models import AccountProfile

from .models import Beat, Genre
from .serializers import BeatCreateSerializer, BeatDetailSerializer, BeatListSerializer, GenreSerializer


class GenreViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for browsing active music genres.
    
    Endpoints:
    - GET /api/mvp/catalog/genres/ — List all active genres
    - GET /api/mvp/catalog/genres/{id}/ — Retrieve a specific genre
    """
    queryset = Genre.objects.filter(is_active=True).order_by("name")
    serializer_class = GenreSerializer
    permission_classes = [AllowAny]


class BeatViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet):
    """
    ViewSet for browsing and uploading beats.
    
    Endpoints:
    - GET /api/mvp/catalog/beats/ — List active beats (pagination optional)
    - GET /api/mvp/catalog/beats/{slug_or_id}/ — Retrieve beat by slug or numeric ID
    - POST /api/mvp/catalog/beats/ — Create new beat (requires authentication + producer role)
    
    Permissions:
    - List/Retrieve: Public (anyone)
    - Create: Authenticated producer only
    
    Lookup:
    - By slug (primary): /api/mvp/catalog/beats/midnight-bounce/
    - By numeric ID (fallback): /api/mvp/catalog/beats/42/
    """
    queryset = Beat.objects.select_related("producer", "genre").prefetch_related("tags").all()
    lookup_field = "slug"

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated()]
        return [AllowAny()]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action in {"list", "retrieve"}:
            return qs.filter(is_active=True)
        return qs

    def get_serializer_class(self):
        if self.action == "create":
            return BeatCreateSerializer
        if self.action == "retrieve":
            return BeatDetailSerializer
        return BeatListSerializer

    def get_object(self):
        """Support lookup by both slug and numeric ID."""
        value = self.kwargs.get(self.lookup_field)
        queryset = self.filter_queryset(self.get_queryset())
        
        # Try numeric ID first if value looks like a number
        if value and str(value).isdigit():
            try:
                return queryset.get(pk=int(value))
            except Beat.DoesNotExist:
                pass
        
        # Fall back to slug lookup
        try:
            return queryset.get(slug=value)
        except Beat.DoesNotExist:
            raise NotFound(f"Beat '{value}' not found or is not available.")

    def perform_create(self, serializer):
        """Save beat with authenticated user as producer."""
        profile = getattr(self.request.user, "account_profile", None)
        if profile and profile.role != AccountProfile.Role.PRODUCER:
            raise PermissionDenied("Only producers can upload beats.")
        serializer.save(producer=self.request.user)
