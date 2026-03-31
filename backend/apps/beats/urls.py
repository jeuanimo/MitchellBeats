from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BeatViewSet,
    CommentViewSet,
    CreateCheckoutSessionView,
    LicenseViewSet,
    LikeViewSet,
    MessageViewSet,
    NotificationViewSet,
    OrderViewSet,
    PurchasedBeatDownloadView,
    StripeWebhookView,
)

router = DefaultRouter()
router.register("beats", BeatViewSet, basename="beat")
router.register("licenses", LicenseViewSet, basename="license")
router.register("orders", OrderViewSet, basename="order")
router.register("comments", CommentViewSet, basename="comment")
router.register("likes", LikeViewSet, basename="like")
router.register("messages", MessageViewSet, basename="message")
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("payments/checkout-session/", CreateCheckoutSessionView.as_view(), name="checkout-session"),
    path("payments/webhook/", StripeWebhookView.as_view(), name="stripe-webhook"),
    path("payments/download/", PurchasedBeatDownloadView.as_view(), name="purchased-beat-download"),
    path("", include(router.urls)),
]
