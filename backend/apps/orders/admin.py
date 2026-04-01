from django.contrib import admin

from .models import Order, OrderItem, PurchaseAccess


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "buyer", "status", "total_amount", "created_at")
    list_filter = ("status",)
    search_fields = ("buyer__username",)
    inlines = [OrderItemInline]


@admin.register(PurchaseAccess)
class PurchaseAccessAdmin(admin.ModelAdmin):
    list_display = ("id", "buyer", "beat", "download_count", "granted_at")
    search_fields = ("buyer__username", "beat__title", "beat__slug")
