from django.contrib import admin

from .models import Order, OrderItem, OrderStatusHistory


class ItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product_name", "color_name", "size_label", "sku", "unit_price", "quantity")


class HistoryInline(admin.TabularInline):
    model = OrderStatusHistory
    extra = 0
    readonly_fields = ("from_status", "to_status", "note", "changed_by", "created_at")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("number", "full_name", "phone", "wilaya", "status", "total", "created_at")
    list_filter = ("status", "delivery_type", "wilaya")
    search_fields = ("number", "phone", "full_name")
    readonly_fields = ("number", "subtotal", "shipping_cost", "discount", "total", "ip_address", "status")
    inlines = [ItemInline, HistoryInline]
