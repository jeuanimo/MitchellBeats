from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from apps.catalog.models import Beat, Genre
from apps.licenses.models import LicenseType

from .models import Order, PurchaseAccess

User = get_user_model()


class CheckoutFlowTests(APITestCase):
    """Tests for checkout and order creation."""
    
    def setUp(self):
        self.producer = User.objects.create_user(username="producer1", email="producer1@example.com", password="pass12345")
        self.buyer = User.objects.create_user(username="buyer1", email="buyer1@example.com", password="pass12345")
        self.genre, _ = Genre.objects.get_or_create(slug="trap", defaults={"name": "Trap", "is_active": True})
        self.beat = Beat.objects.create(
            title="Main Character",
            producer=self.producer,
            bpm=150,
            musical_key="Dm",
            genre=self.genre,
            price=Decimal("30.00"),
            is_active=True,
        )
        # Use a test-specific license to avoid seeded data conflicts
        self.license_type, _ = LicenseType.objects.get_or_create(
            code="test-license",
            defaults={
                "name": "Test License",
                "description": "Test license",
                "price_multiplier": Decimal("1.50"),
                "is_active": True,
            },
        )

    def test_checkout_creates_order_and_access(self):
        """Test successful checkout flow."""
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": self.license_type.code},
            format="json",
        )

        self.assertEqual(res.status_code, 201)
        self.assertEqual(Order.objects.count(), 1)
        order = Order.objects.first()
        self.assertEqual(order.status, Order.Status.PAID)
        self.assertEqual(order.items.count(), 1)
        self.assertTrue(PurchaseAccess.objects.filter(buyer=self.buyer, beat=self.beat).exists())

    def test_checkout_requires_authentication(self):
        """Unauthenticated users cannot checkout."""
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": self.license_type.code},
            format="json",
        )
        self.assertEqual(res.status_code, 401)

    def test_checkout_with_invalid_beat(self):
        """Checkout fails if beat doesn't exist."""
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": "nonexistent", "license_code": self.license_type.code},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("beat_slug", res.data)

    def test_checkout_with_inactive_beat(self):
        """Checkout fails if beat is inactive."""
        self.beat.is_active = False
        self.beat.save()
        
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": self.license_type.code},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("beat_slug", res.data)

    def test_checkout_with_invalid_license(self):
        """Checkout fails if license type doesn't exist."""
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": "nonexistent"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("license_code", res.data)

    def test_producer_cannot_buy_own_beat(self):
        """Producer cannot purchase their own beat."""
        self.client.force_authenticate(user=self.producer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": self.license_type.code},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("beat_slug", res.data)

    def test_price_calculation_with_multiplier(self):
        """Test order total with license multiplier."""
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": self.license_type.code},
            format="json",
        )
        
        self.assertEqual(res.status_code, 201)
        order = Order.objects.first()
        # Beat price: $30, license multiplier: 1.5x = $45
        expected_price = Decimal("45.00")
        self.assertEqual(order.total_amount, expected_price)

    def test_price_calculation_with_fixed_price(self):
        """Test order total with fixed license price."""
        exclusive_license, _ = LicenseType.objects.get_or_create(
            code="test-exclusive",
            defaults={
                "name": "Test Exclusive",
                "description": "Test exclusive license",
                "fixed_price": Decimal("199.99"),
                "is_active": True,
            },
        )
        
        self.client.force_authenticate(user=self.buyer)
        res = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": exclusive_license.code},
            format="json",
        )
        
        self.assertEqual(res.status_code, 201)
        order = Order.objects.first()
        # Fixed price regardless of beat price
        self.assertEqual(order.total_amount, Decimal("199.99"))

    def test_multiple_purchases_same_beat_same_user(self):
        """User can purchase same beat with different licenses."""
        self.client.force_authenticate(user=self.buyer)
        
        # First purchase
        res1 = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": self.license_type.code},
            format="json",
        )
        self.assertEqual(res1.status_code, 201)
        
        # Create different license type
        basic_license, _ = LicenseType.objects.get_or_create(
            code="basic",
            defaults={
                "name": "Basic",
                "description": "Basic license",
                "price_multiplier": Decimal("1.0"),
                "is_active": True,
            },
        )
        
        # Second purchase with different license
        res2 = self.client.post(
            "/api/mvp/orders/checkout/",
            {"beat_slug": self.beat.slug, "license_code": basic_license.code},
            format="json",
        )
        self.assertEqual(res2.status_code, 201)
        self.assertEqual(Order.objects.count(), 2)
