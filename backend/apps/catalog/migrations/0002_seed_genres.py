from django.db import migrations


def seed_genres(apps, schema_editor):
    Genre = apps.get_model("catalog", "Genre")
    defaults = [
        ("Hip Hop", "hip-hop"),
        ("Trap", "trap"),
        ("R&B", "rnb"),
        ("Pop", "pop"),
        ("Lo-fi", "lo-fi"),
    ]

    for name, slug in defaults:
        Genre.objects.update_or_create(slug=slug, defaults={"name": name, "is_active": True})


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_genres, noop),
    ]
