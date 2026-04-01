from decimal import Decimal

from django.db import migrations


def seed_license_types(apps, schema_editor):
    LicenseType = apps.get_model("licenses", "LicenseType")
    defaults = [
        {
            "name": "Basic License",
            "code": "basic",
            "description": "For non-exclusive digital releases and demos.",
            "price_multiplier": Decimal("1.00"),
            "fixed_price": None,
            "is_active": True,
        },
        {
            "name": "Premium License",
            "code": "premium",
            "description": "Higher usage limits for commercial projects.",
            "price_multiplier": Decimal("2.00"),
            "fixed_price": None,
            "is_active": True,
        },
        {
            "name": "Exclusive License",
            "code": "exclusive",
            "description": "One-time exclusive rights purchase.",
            "price_multiplier": None,
            "fixed_price": Decimal("199.00"),
            "is_active": True,
        },
    ]

    for item in defaults:
        LicenseType.objects.update_or_create(code=item["code"], defaults=item)


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("licenses", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_license_types, noop),
    ]
