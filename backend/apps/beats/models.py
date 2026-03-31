from django.conf import settings
from django.db import models


class Beat(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="beats")
    title = models.CharField(max_length=255)
    bpm = models.PositiveIntegerField()
    musical_key = models.CharField(max_length=20)
    genre = models.CharField(max_length=80)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    file = models.FileField(upload_to="beats/audio/")
    cover_art = models.ImageField(upload_to="beats/covers/", blank=True, null=True)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title


class License(models.Model):
    class Tier(models.TextChoices):
        BASIC = "basic", "Basic"
        PREMIUM = "premium", "Premium"
        EXCLUSIVE = "exclusive", "Exclusive"

    beat = models.ForeignKey(Beat, on_delete=models.CASCADE, related_name="licenses")
    tier = models.CharField(max_length=20, choices=Tier.choices)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    terms = models.TextField(blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["beat", "tier"], name="unique_beat_license_tier")]


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"

    buyer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders")
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sales")
    beat = models.ForeignKey(Beat, on_delete=models.PROTECT, related_name="orders")
    license = models.ForeignKey(License, on_delete=models.PROTECT, related_name="orders")
    amount = models.DecimalField(max_digits=8, decimal_places=2)
    currency = models.CharField(max_length=10, default="usd")
    platform_fee_amount = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    seller_payout_amount = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    stripe_checkout_session_id = models.CharField(max_length=255, blank=True)
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    download_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)


class Comment(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="beat_comments")
    beat = models.ForeignKey(Beat, on_delete=models.CASCADE, related_name="comments")
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class Like(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="beat_likes")
    beat = models.ForeignKey(Beat, on_delete=models.CASCADE, related_name="likes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "beat"], name="unique_beat_like")]


class Message(models.Model):
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages")
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="received_messages")
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Notification(models.Model):
    class Kind(models.TextChoices):
        ORDER = "order", "Order"
        LIKE = "like", "Like"
        COMMENT = "comment", "Comment"
        FOLLOW = "follow", "Follow"
        MESSAGE = "message", "Message"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="triggered_notifications",
        null=True,
        blank=True,
    )
    kind = models.CharField(max_length=20, choices=Kind.choices)
    message = models.CharField(max_length=255)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class DAWProject(models.Model):
    class DAWType(models.TextChoices):
        FL_STUDIO = "fl_studio", "FL Studio"
        ABLETON = "ableton", "Ableton"
        LOGIC = "logic", "Logic"

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="daw_projects")
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    daw_type = models.CharField(max_length=20, choices=DAWType.choices)
    project_zip = models.FileField(upload_to="daw_projects/")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
