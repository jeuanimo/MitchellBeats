from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import models


class LicenseType(models.Model):
    name = models.CharField(max_length=80)
    code = models.SlugField(max_length=50, unique=True)
    description = models.TextField(blank=True)
    price_multiplier = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    fixed_price = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.code})"

    def clean(self):
        if self.price_multiplier is None and self.fixed_price is None:
            raise ValidationError("Set either price_multiplier or fixed_price.")

    def get_price_for_beat(self, beat_price: Decimal) -> Decimal:
        if self.fixed_price is not None:
            return self.fixed_price
        multiplier = self.price_multiplier or Decimal("1.00")
        return (beat_price * multiplier).quantize(Decimal("0.01"))
