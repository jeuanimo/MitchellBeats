from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Follow, Profile
from .permissions import IsSelfOrReadOnly
from .serializers import FollowSerializer, ProfileSerializer, RegisterSerializer

User = get_user_model()


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({"id": user.id, "username": user.username, "email": user.email}, status=status.HTTP_201_CREATED)


class ProfileViewSet(viewsets.ModelViewSet):
    queryset = Profile.objects.select_related("user").all()
    serializer_class = ProfileSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "by_username"]:
            return []
        return [IsAuthenticated(), IsSelfOrReadOnly()]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    @action(detail=False, methods=["get"], url_path="me", permission_classes=[IsAuthenticated])
    def me(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)

    @action(detail=False, methods=["patch"], url_path="me/upload-avatar", permission_classes=[IsAuthenticated])
    def upload_avatar(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        if "avatar" not in request.FILES:
            return Response({"error": "No avatar file provided."}, status=status.HTTP_400_BAD_REQUEST)
        profile.avatar = request.FILES["avatar"]
        profile.save()
        serializer = self.get_serializer(profile)
        return Response(serializer.data)

    @action(detail=False, methods=["patch"], url_path="me/upload-cover", permission_classes=[IsAuthenticated])
    def upload_cover(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        if "cover_image" not in request.FILES:
            return Response({"error": "No cover_image file provided."}, status=status.HTTP_400_BAD_REQUEST)
        profile.cover_image = request.FILES["cover_image"]
        profile.save()
        serializer = self.get_serializer(profile)
        return Response(serializer.data)

    @action(detail=False, methods=["patch"], url_path="me/update", permission_classes=[IsAuthenticated])
    def update_me(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        serializer = self.get_serializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="by-username/(?P<username>[^/.]+)")
    def by_username(self, request, username=None):
        profile = get_object_or_404(Profile.objects.select_related("user"), user__username=username)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)


class FollowViewSet(mixins.CreateModelMixin, mixins.DestroyModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = FollowSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Follow.objects.select_related("follower", "following").filter(follower=self.request.user)

    def perform_create(self, serializer):
        serializer.save(follower=self.request.user)
