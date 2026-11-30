from django.contrib import admin

from .models import Claim


@admin.register(Claim)
class ClaimAdmin(admin.ModelAdmin):
    list_display = ("full_name", "phone", "claim_type", "order_number", "status", "created_at")
    list_filter = ("status", "claim_type")
    search_fields = ("full_name", "phone", "order_number")
