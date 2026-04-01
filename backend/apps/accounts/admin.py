from django.contrib import admin

from .models import AccountProfile


@admin.register(AccountProfile)
class AccountProfileAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "role", "display_name", "updated_at")
    list_filter = ("role",)
    search_fields = ("user__username", "user__email", "display_name")
