from django.db import models


class Wilaya(models.Model):
    """An Algerian wilaya with its delivery prices (DA)."""

    code = models.PositiveSmallIntegerField(unique=True)
    name = models.CharField(max_length=80)
    home_price = models.PositiveIntegerField(default=600, help_text="Home delivery price (DA)")
    desk_price = models.PositiveIntegerField(
        null=True, blank=True, help_text="Stop-desk price (DA). Empty = stop-desk unavailable."
    )
    delivery_days = models.CharField(max_length=20, default="1-3")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code:02d} - {self.name}"

    def price_for(self, delivery_type: str) -> int | None:
        return self.desk_price if delivery_type == "desk" else self.home_price


class Commune(models.Model):
    wilaya = models.ForeignKey(Wilaya, related_name="communes", on_delete=models.CASCADE)
    name = models.CharField(max_length=120)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name
