from django.contrib import admin

from .models import Beat, Comment, DAWProject, License, Like, Message, Notification, Order


@admin.register(Beat)
class BeatAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "owner", "genre", "price", "is_published", "created_at")
    list_filter = ("is_published", "genre")
    search_fields = ("title", "owner__username")


@admin.register(License)
class LicenseAdmin(admin.ModelAdmin):
    list_display = ("id", "beat", "tier", "price")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "buyer", "seller", "beat", "amount", "status", "created_at")
    list_filter = ("status",)


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("id", "beat", "user", "created_at")


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ("id", "beat", "user", "created_at")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "sender", "recipient", "is_read", "created_at")


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "kind", "is_read", "created_at")


@admin.register(DAWProject)
class DAWProjectAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "owner", "daw_type", "created_at")
