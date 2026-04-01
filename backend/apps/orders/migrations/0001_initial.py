from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("catalog", "0001_initial"),
        ("licenses", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Order",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("status", models.CharField(choices=[("pending", "Pending"), ("paid", "Paid"), ("failed", "Failed")], default="pending", max_length=20)),
                ("total_amount", models.DecimalField(decimal_places=2, default=0, max_digits=8)),
                ("external_checkout_id", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("buyer", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="mvp_orders", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.CreateModel(
            name="OrderItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("unit_price", models.DecimalField(decimal_places=2, max_digits=8)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("beat", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="order_items", to="catalog.beat")),
                ("license_type", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="order_items", to="licenses.licensetype")),
                ("order", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="items", to="orders.order")),
            ],
        ),
        migrations.CreateModel(
            name="PurchaseAccess",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("download_count", models.PositiveIntegerField(default=0)),
                ("granted_at", models.DateTimeField(auto_now_add=True)),
                ("beat", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="purchase_accesses", to="catalog.beat")),
                ("buyer", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="purchase_accesses", to=settings.AUTH_USER_MODEL)),
                ("order_item", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="access_records", to="orders.orderitem")),
            ],
        ),
        migrations.AddConstraint(
            model_name="purchaseaccess",
            constraint=models.UniqueConstraint(fields=("buyer", "beat"), name="unique_buyer_beat_access"),
        ),
    ]
