from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework import serializers as drf_serializers

from .models import Beat, Genre
from .serializers import BeatCreateSerializer

User = get_user_model()


class CatalogApiTests(APITestCase):
    """Tests for catalog endpoints: list, detail, create."""
    
    def setUp(self):
        self.producer = User.objects.create_user(username="prod1", email="prod1@example.com", password="pass12345")
        self.genre, _ = Genre.objects.get_or_create(slug="hip-hop", defaults={"name": "Hip Hop", "is_active": True})
        self.beat = Beat.objects.create(
            title="Night Drive",
            producer=self.producer,
            description="Dark trap beat",
            bpm=140,
            musical_key="C#m",
            genre=self.genre,
            price=Decimal("25.00"),
            is_active=True,
        )
        Beat.objects.create(
            title="Hidden Draft",
            producer=self.producer,
            bpm=120,
            musical_key="Am",
            genre=self.genre,
            price=Decimal("15.00"),
            is_active=False,
        )

    def test_list_active_beats(self):
        res = self.client.get("/api/mvp/catalog/beats/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]["slug"], self.beat.slug)

    def test_beat_detail_by_slug(self):
        res = self.client.get(f"/api/mvp/catalog/beats/{self.beat.slug}/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["title"], "Night Drive")

    def test_beat_detail_by_numeric_id(self):
        """Test fallback numeric ID lookup."""
        res = self.client.get(f"/api/mvp/catalog/beats/{self.beat.id}/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["id"], self.beat.id)

    def test_beat_not_found(self):
        """Test 404 on invalid slug."""
        res = self.client.get("/api/mvp/catalog/beats/nonexistent/")
        self.assertEqual(res.status_code, 404)

    def test_model_string_representation(self):
        self.assertIn("Night Drive", str(self.beat))

    def test_inactive_beat_not_in_list(self):
        """Verify inactive beats are filtered out."""
        res = self.client.get("/api/mvp/catalog/beats/")
        slugs = [b["slug"] for b in res.data]
        self.assertNotIn("hidden-draft", slugs)

    def test_inactive_beat_not_retrievable(self):
        """Verify inactive beats can't be retrieved directly."""
        beat = Beat.objects.create(
            title="Private",
            producer=self.producer,
            bpm=100,
            musical_key="Am",
            genre=self.genre,
            price=Decimal("10.00"),
            is_active=False,
        )
        res = self.client.get(f"/api/mvp/catalog/beats/{beat.slug}/")
        self.assertEqual(res.status_code, 404)


class BeatCreateValidationTests(APITestCase):
    """Tests for BeatCreateSerializer validation."""
    
    def setUp(self):
        self.producer = User.objects.create_user(username="prod2", email="prod2@example.com", password="pass12345")
        self.genre, _ = Genre.objects.get_or_create(slug="trap", defaults={"name": "Trap", "is_active": True})

    def _validate_beat(self, data):
        """Helper to validate beat data."""
        serializer = BeatCreateSerializer(data=data)
        return serializer.is_valid(), serializer.errors

    def test_valid_beat_creation(self):
        """Test successful beat creation with valid data."""
        data = {
            "title": "Valid Beat",
            "description": "A valid beat",
            "bpm": 150,
            "musical_key": "F#m",
            "genre": self.genre.id,
            "price": Decimal("29.99"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertTrue(is_valid, errors)

    def test_title_required(self):
        """Title must not be empty or too short."""
        data = {
            "title": "",
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("25.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("title", errors)

    def test_title_too_short(self):
        """Title must be at least 3 characters."""
        data = {
            "title": "AB",
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("25.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        # 'AB' is 2 chars, should fail validation
        self.assertFalse(is_valid, f"'AB' (2 chars) should fail validation. Got: {errors}")

    def test_title_too_long(self):
        """Title cannot exceed 200 characters."""
        data = {
            "title": "A" * 201,
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("25.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("title", errors)

    def test_price_negative(self):
        """Price cannot be negative."""
        data = {
            "title": "Valid Title",
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("-10.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("price", errors)

    def test_price_too_high(self):
        """Price cannot exceed $999."""
        data = {
            "title": "Valid Title",
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("1000.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("price", errors)

    def test_price_zero_allowed(self):
        """Price of $0 should be allowed (free beats)."""
        data = {
            "title": "Free Beat",
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("0.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertTrue(is_valid, errors)

    def test_bpm_invalid_range(self):
        """BPM must be between 1 and 300."""
        # BPM too low (negative)
        data = {
            "title": "Valid Title",
            "bpm": -1,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("25.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("bpm", errors)

        # BPM too high
        data["bpm"] = 301
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("bpm", errors)

    def test_musical_key_required(self):
        """Musical key is required."""
        data = {
            "title": "Valid Title",
            "bpm": 140,
            "musical_key": "",
            "genre": self.genre.id,
            "price": Decimal("25.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("musical_key", errors)

    def test_description_too_long(self):
        """Description cannot exceed 5000 characters."""
        data = {
            "title": "Valid Title",
            "description": "A" * 5001,
            "bpm": 140,
            "musical_key": "C#m",
            "genre": self.genre.id,
            "price": Decimal("25.00"),
            "is_active": True,
        }
        is_valid, errors = self._validate_beat(data)
        self.assertFalse(is_valid)
        self.assertIn("description", errors)

    def test_slug_auto_generation(self):
        """Test that slug is auto-generated from title."""
        beat = Beat.objects.create(
            title="Test Beat Here",
            producer=self.producer,
            bpm=140,
            musical_key="C#m",
            genre=self.genre,
            price=Decimal("25.00"),
            is_active=True,
        )
        self.assertIsNotNone(beat.slug)
        self.assertIn("test-beat", beat.slug)
