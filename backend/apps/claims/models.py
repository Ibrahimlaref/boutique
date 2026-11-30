from django.db import models

from apps.core.models import TimeStampedModel


class Claim(TimeStampedModel):
    TYPES = [("exchange", "Échange"), ("return", "Retour"), ("complaint", "Réclamation"), ("other", "Autre")]
    STATUSES = [("open", "Ouverte"), ("in_progress", "En cours"), ("resolved", "Résolue")]

    claim_type = models.CharField(max_length=20, choices=TYPES, default="exchange")
    order_number = models.CharField(max_length=30, blank=True)
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUSES, default="open")
    admin_note = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.get_claim_type_display()} — {self.full_name}"
