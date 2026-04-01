from decimal import Decimal

from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Genre(models.Model):
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=100, unique=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(max_length=80, unique=True)

    def __str__(self):
        return self.name


class Beat(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=280, unique=True, blank=True)
    producer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="catalog_beats")
    description = models.TextField(blank=True)
    bpm = models.PositiveIntegerField()
    musical_key = models.CharField(max_length=20)
    genre = models.ForeignKey(Genre, on_delete=models.PROTECT, related_name="beats")
    tags = models.ManyToManyField(Tag, blank=True, related_name="beats")
    price = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal("29.99"))
    cover_image = models.ImageField(upload_to="mvp/beats/covers/", blank=True, null=True)
    preview_file = models.FileField(upload_to="mvp/beats/previews/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} by {self.producer.username}"

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.title)[:240] or "beat"
            slug_candidate = base_slug
            idx = 2
            while Beat.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base_slug}-{idx}"
                idx += 1
            self.slug = slug_candidate
        super().save(*args, **kwargs)
