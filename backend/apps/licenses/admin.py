from django.contrib import admin

from .models import LicenseType


@admin.register(LicenseType)
class LicenseTypeAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "code", "price_multiplier", "fixed_price", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "code")
