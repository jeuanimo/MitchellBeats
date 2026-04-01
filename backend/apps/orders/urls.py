from django.urls import path

from .views import CheckoutPlaceholderView

urlpatterns = [
    path("checkout/", CheckoutPlaceholderView.as_view(), name="mvp-checkout"),
]
