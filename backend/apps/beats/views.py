import stripe
from decimal import Decimal

from django.conf import settings
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils.decorators import method_decorator

from .models import Beat, Comment, DAWProject, License, Like, Message, Notification, Order
from .permissions import IsMessageParticipant, IsOwnerOrReadOnly
from .serializers import (
    BeatSerializer,
    CommentSerializer,
    DAWProjectSerializer,
    LicenseSerializer,
    LikeSerializer,
    MessageSerializer,
    NotificationSerializer,
    OrderSerializer,
)
from .utils import get_signed_media_url

stripe.api_key = getattr(settings, "STRIPE_SECRET_KEY", "")


class BeatViewSet(viewsets.ModelViewSet):
    queryset = Beat.objects.select_related("owner").all().order_by("-created_at")
    serializer_class = BeatSerializer
    permission_classes = [IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class LicenseViewSet(viewsets.ModelViewSet):
    queryset = License.objects.select_related("beat", "beat__owner").all()
    serializer_class = LicenseSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]


class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.select_related("buyer", "seller", "beat", "license").filter(
            Q(buyer=self.request.user) | Q(seller=self.request.user)
        )


class CommentViewSet(viewsets.ModelViewSet):
    queryset = Comment.objects.select_related("user", "beat").all().order_by("-created_at")
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class LikeViewSet(mixins.CreateModelMixin, mixins.DestroyModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = LikeSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = Like.objects.select_related("user", "beat").all().order_by("-created_at")
        beat_id = self.request.query_params.get("beat")
        if beat_id:
            queryset = queryset.filter(beat_id=beat_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class MessageViewSet(viewsets.ModelViewSet):
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated, IsMessageParticipant]

    def get_queryset(self):
        return Message.objects.select_related("sender", "recipient").filter(
            Q(sender=self.request.user) | Q(recipient=self.request.user)
        ).order_by("-created_at")

    def perform_create(self, serializer):
        message = serializer.save(sender=self.request.user)
        Notification.objects.create(
            user=message.recipient,
            actor=message.sender,
            kind=Notification.Kind.MESSAGE,
            message=f"New message from {message.sender.username}",
        )


class NotificationViewSet(mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.select_related("actor").filter(user=self.request.user).order_by("-created_at")

    @action(detail=True, methods=["post"])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return Response(self.get_serializer(notification).data)


class DAWProjectViewSet(viewsets.ModelViewSet):
    serializer_class = DAWProjectSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]

    def get_queryset(self):
        if self.request.user.is_staff:
            return DAWProject.objects.select_related("owner").all().order_by("-created_at")
        return DAWProject.objects.select_related("owner").filter(owner=self.request.user).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class CreateCheckoutSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        beat_id = request.data.get("beat_id")
        license_tier = request.data.get("license_tier")
        success_url = request.data.get("success_url")
        cancel_url = request.data.get("cancel_url")

        beat = get_object_or_404(Beat, id=beat_id, is_published=True)
        license_obj = get_object_or_404(License, beat=beat, tier=license_tier)

        if beat.owner_id == request.user.id:
            return Response({"detail": "You cannot purchase your own beat."}, status=status.HTTP_400_BAD_REQUEST)

        if license_obj.tier == License.Tier.EXCLUSIVE and Order.objects.filter(
            license=license_obj,
            status=Order.Status.PAID,
        ).exists():
            return Response(
                {"detail": "This exclusive license has already been sold."},
                status=status.HTTP_409_CONFLICT,
            )

        platform_fee_bps = int(getattr(settings, "STRIPE_PLATFORM_FEE_BPS", 0) or 0)
        gross_amount = license_obj.price
        platform_fee_amount = (gross_amount * Decimal(platform_fee_bps) / Decimal("10000")).quantize(Decimal("0.01"))
        seller_payout_amount = (gross_amount - platform_fee_amount).quantize(Decimal("0.01"))

        order = Order.objects.create(
            buyer=request.user,
            seller=beat.owner,
            beat=beat,
            license=license_obj,
            amount=gross_amount,
            platform_fee_amount=platform_fee_amount,
            seller_payout_amount=seller_payout_amount,
            status=Order.Status.PENDING,
        )

        if not stripe.api_key:
            return Response(
                {"detail": "Stripe key is not configured.", "order_id": order.id},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        metadata = {
            "order_id": str(order.id),
            "beat_id": str(beat.id),
            "license_tier": license_obj.tier,
            "platform_fee_bps": str(platform_fee_bps),
        }

        session_kwargs = {
            "payment_method_types": ["card"],
            "mode": "payment",
            "line_items": [
                {
                    "price_data": {
                        "currency": "usd",
                        "product_data": {"name": f"{beat.title} ({license_obj.tier})"},
                        "unit_amount": int(license_obj.price * 100),
                    },
                    "quantity": 1,
                }
            ],
            "success_url": success_url,
            "cancel_url": cancel_url,
            "metadata": metadata,
        }

        # Future split-payment feature:
        # - set `stripe_account` + `payment_intent_data.transfer_data.destination`
        # - set `payment_intent_data.application_fee_amount`
        # once connected accounts are available.
        session = stripe.checkout.Session.create(**session_kwargs)

        order.stripe_checkout_session_id = session.id
        order.save(update_fields=["stripe_checkout_session_id"])

        return Response({"checkout_session_id": session.id, "checkout_url": session.url, "order_id": order.id})


@method_decorator(csrf_exempt, name="dispatch")
class StripeWebhookView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        payload = request.body
        sig_header = request.META.get("HTTP_STRIPE_SIGNATURE")
        endpoint_secret = getattr(settings, "STRIPE_WEBHOOK_SECRET", "")

        if not endpoint_secret:
            return Response({"detail": "Webhook secret not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        try:
            event = stripe.Webhook.construct_event(payload, sig_header, endpoint_secret)
        except (ValueError, stripe.error.SignatureVerificationError):
            return Response({"detail": "Invalid payload or signature."}, status=status.HTTP_400_BAD_REQUEST)

        if event.get("type") == "checkout.session.completed":
            session = event["data"]["object"]
            order_id = session.get("metadata", {}).get("order_id")
            payment_intent = session.get("payment_intent", "")
            if order_id:
                order = Order.objects.select_related("buyer", "seller", "beat", "license").filter(id=order_id).first()
                if order and order.status != Order.Status.PAID:
                    order.status = Order.Status.PAID
                    order.stripe_payment_intent_id = payment_intent
                    order.paid_at = timezone.now()
                    order.save(update_fields=["status", "stripe_payment_intent_id", "paid_at"])
                    Notification.objects.create(
                        user=order.buyer,
                        actor=order.seller,
                        kind=Notification.Kind.ORDER,
                        message=f"Purchase complete: {order.beat.title} ({order.license.get_tier_display()})",
                    )

        if event.get("type") in {"checkout.session.expired", "checkout.session.async_payment_failed"}:
            session = event["data"]["object"]
            order_id = session.get("metadata", {}).get("order_id")
            if order_id:
                Order.objects.filter(id=order_id, status=Order.Status.PENDING).update(status=Order.Status.FAILED)

        return Response({"received": True})


class PurchasedBeatDownloadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        beat_id = request.data.get("beat_id")
        license_tier = request.data.get("license_tier")

        if not beat_id:
            return Response({"detail": "beat_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        beat = get_object_or_404(Beat, id=beat_id, is_published=True)

        order_query = Order.objects.filter(
            buyer=request.user,
            beat=beat,
            status=Order.Status.PAID,
        ).select_related("license")

        if license_tier:
            order_query = order_query.filter(license__tier=license_tier)

        order = order_query.order_by("-paid_at", "-created_at").first()
        if not order:
            return Response({"detail": "No paid purchase found for this beat."}, status=status.HTTP_403_FORBIDDEN)

        download_url = get_signed_media_url(beat.file.name if beat.file else None)
        if not download_url:
            return Response(
                {"detail": "Download file is unavailable."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        Order.objects.filter(id=order.id).update(download_count=F("download_count") + 1)

        return Response(
            {
                "order_id": order.id,
                "beat_id": beat.id,
                "license_tier": order.license.tier,
                "download_url": download_url,
            }
        )
