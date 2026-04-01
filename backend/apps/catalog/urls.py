from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import BeatViewSet, GenreViewSet

router = DefaultRouter()
router.register("beats", BeatViewSet, basename="mvp-beat")
router.register("genres", GenreViewSet, basename="mvp-genre")

urlpatterns = [
    path("", include(router.urls)),
]
