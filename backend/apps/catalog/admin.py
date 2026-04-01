from django.contrib import admin

from .models import Beat, Genre, Tag


@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "is_active")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Beat)
class BeatAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "slug", "producer", "genre", "price", "is_active", "created_at")
    list_filter = ("is_active", "genre")
    search_fields = ("title", "producer__username", "slug")
    autocomplete_fields = ("producer", "genre", "tags")
