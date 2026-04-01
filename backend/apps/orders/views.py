from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Order, OrderItem, PurchaseAccess
from .serializers import CheckoutSerializer, OrderSerializer


class CheckoutPlaceholderView(APIView):
    """
    Placeholder checkout endpoint that creates and marks orders as paid immediately.
    
    This is a simplified MVP implementation. In production, this would integrate with
    Stripe to create a checkout session, and mark orders PAID only after webhook confirmation.
    
    Endpoint:
    - POST /api/mvp/orders/checkout/
    
    Request Body:
    {
        "beat_slug": "midnight-bounce",
        "license_code": "basic"
    }
    
    Response:
    {
        "id": 1,
        "buyer": 42,
        "status": "paid",
        "total_amount": "29.99",
        "external_checkout_id": "placeholder-checkout",
        "created_at": "2026-03-31T...",
        "items": [...]
    }
    
    Permissions:
    - Authenticated user only (anonymous users rejected)
    
    Validation:
    - Beat must exist and be active
    - License type must exist and be active
    - User cannot purchase their own beat
    
    Side Effects:
    - Creates Order (PAID status immediately)
    - Creates OrderItem with computed price
    - Creates PurchaseAccess record for buyer
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CheckoutSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        beat = serializer.validated_data["beat"]
        license_type = serializer.validated_data["license_type"]
        purchase_price = license_type.get_price_for_beat(beat.price)

        # Placeholder checkout implementation:
        # marks order as paid and grants access immediately.
        # TODO: Replace with real Stripe integration that:
        # 1. Creates checkout session
        # 2. Returns session.url to redirect browser
        # 3. Marks PAID only on webhook confirmation
        order = Order.objects.create(
            buyer=request.user,
            status=Order.Status.PAID,
            total_amount=purchase_price,
            external_checkout_id="placeholder-checkout",
        )

        item = OrderItem.objects.create(
            order=order,
            beat=beat,
            license_type=license_type,
            unit_price=purchase_price,
        )

        PurchaseAccess.objects.get_or_create(
            buyer=request.user,
            beat=beat,
            defaults={"order_item": item},
        )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
