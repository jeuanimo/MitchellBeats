from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Genre",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=80, unique=True)),
                ("slug", models.SlugField(max_length=100, unique=True)),
                ("is_active", models.BooleanField(default=True)),
            ],
        ),
        migrations.CreateModel(
            name="Tag",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=50, unique=True)),
                ("slug", models.SlugField(max_length=80, unique=True)),
            ],
        ),
        migrations.CreateModel(
            name="Beat",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=255)),
                ("slug", models.SlugField(blank=True, max_length=280, unique=True)),
                ("description", models.TextField(blank=True)),
                ("bpm", models.PositiveIntegerField()),
                ("musical_key", models.CharField(max_length=20)),
                ("price", models.DecimalField(decimal_places=2, default="29.99", max_digits=8)),
                ("cover_image", models.ImageField(blank=True, null=True, upload_to="mvp/beats/covers/")),
                ("preview_file", models.FileField(blank=True, null=True, upload_to="mvp/beats/previews/")),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("genre", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="beats", to="catalog.genre")),
                ("producer", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="catalog_beats", to=settings.AUTH_USER_MODEL)),
                ("tags", models.ManyToManyField(blank=True, related_name="beats", to="catalog.tag")),
            ],
            options={"ordering": ["-created_at"]},
        ),
    ]
