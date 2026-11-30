from django.contrib import admin

from .models import Coupon


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "discount_type", "value", "free_shipping", "used_count", "max_uses", "is_active", "ends_at")
    list_filter = ("is_active", "discount_type")
