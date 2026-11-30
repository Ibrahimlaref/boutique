from django.db import models
from django.utils import timezone

from apps.core.models import TimeStampedModel


class Coupon(TimeStampedModel):
    PERCENT = "percent"
    FIXED = "fixed"
    TYPES = [(PERCENT, "Pourcentage"), (FIXED, "Montant fixe (DA)")]

    code = models.CharField(max_length=30, unique=True)
    description = models.CharField(max_length=160, blank=True)
    discount_type = models.CharField(max_length=10, choices=TYPES, default=PERCENT)
    value = models.PositiveIntegerField(help_text="Percent (1-100) or amount in DA")
    free_shipping = models.BooleanField(default=False)
    min_subtotal = models.PositiveIntegerField(default=0)
    max_uses = models.PositiveIntegerField(null=True, blank=True, help_text="Empty = unlimited")
    used_count = models.PositiveIntegerField(default=0, editable=False)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return self.code

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def check_usable(self, subtotal: int) -> str | None:
        """Return an error message, or None when the coupon can be applied."""
        now = timezone.now()
        if not self.is_active:
            return "Ce code promo n'est plus actif."
        if self.starts_at and now < self.starts_at:
            return "Ce code promo n'est pas encore valable."
        if self.ends_at and now > self.ends_at:
            return "Ce code promo a expiré."
        if self.max_uses is not None and self.used_count >= self.max_uses:
            return "Ce code promo a atteint sa limite d'utilisation."
        if subtotal < self.min_subtotal:
            return f"Montant minimum de {self.min_subtotal} DA requis pour ce code."
        return None

    def discount_for(self, subtotal: int) -> int:
        if self.discount_type == self.PERCENT:
            return min(subtotal, subtotal * min(self.value, 100) // 100)
        return min(subtotal, self.value)
