"""
Mobile API URL routing.
All endpoints under /api/mobile/v1/
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    MobileBeatsViewSet,
    MobileUsersViewSet,
    MobileOrdersViewSet,
    MobileMessagesViewSet,
    MobileNotificationsViewSet
)

router = DefaultRouter()
router.register(r'beats', MobileBeatsViewSet, basename='mobile-beats')
router.register(r'users', MobileUsersViewSet, basename='mobile-users')
router.register(r'orders', MobileOrdersViewSet, basename='mobile-orders')
router.register(r'messages', MobileMessagesViewSet, basename='mobile-messages')
router.register(r'notifications', MobileNotificationsViewSet, basename='mobile-notifications')

app_name = 'mobile'

urlpatterns = [
    path('', include(router.urls)),
]
