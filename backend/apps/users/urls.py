from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import FollowViewSet, ProfileViewSet, RegisterView

router = DefaultRouter()
router.register("profiles", ProfileViewSet, basename="profile")
router.register("follows", FollowViewSet, basename="follow")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("", include(router.urls)),
]
