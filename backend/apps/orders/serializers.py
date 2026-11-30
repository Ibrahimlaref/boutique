from rest_framework import serializers

from apps.core.validators import HoneypotMixin, validate_algerian_phone
from apps.shipping.models import Wilaya

from .models import Order, OrderItem, OrderStatusHistory


class CartItemSerializer(serializers.Serializer):
    variant = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=10)


class QuoteRequestSerializer(serializers.Serializer):
    items = CartItemSerializer(many=True)
    wilaya = serializers.PrimaryKeyRelatedField(queryset=Wilaya.objects.filter(is_active=True), required=False, allow_null=True)
    delivery_type = serializers.ChoiceField(choices=Order.Delivery.choices, default=Order.Delivery.HOME)
    coupon_code = serializers.CharField(required=False, allow_blank=True, max_length=30)


class QuoteLineSerializer(serializers.Serializer):
    variant = serializers.IntegerField()
    quantity = serializers.IntegerField()
    unit_price = serializers.IntegerField()
    total = serializers.IntegerField()
    stock = serializers.IntegerField()


class QuoteResponseSerializer(serializers.Serializer):
    lines = QuoteLineSerializer(many=True)
    subtotal = serializers.IntegerField()
    shipping_cost = serializers.IntegerField()
    discount = serializers.IntegerField()
    total = serializers.IntegerField()
    coupon_code = serializers.CharField(allow_null=True)
    coupon_error = serializers.CharField(allow_null=True)
    free_shipping_applied = serializers.BooleanField()


class OrderCreateSerializer(HoneypotMixin, serializers.Serializer):
    items = CartItemSerializer(many=True, allow_empty=False)
    full_name = serializers.CharField(max_length=120, min_length=3)
    phone = serializers.CharField(max_length=20)
    email = serializers.EmailField(required=False, allow_blank=True)
    wilaya = serializers.PrimaryKeyRelatedField(queryset=Wilaya.objects.filter(is_active=True))
    commune = serializers.CharField(max_length=120)
    address = serializers.CharField(max_length=255, required=False, allow_blank=True)
    delivery_type = serializers.ChoiceField(choices=Order.Delivery.choices)
    coupon_code = serializers.CharField(required=False, allow_blank=True, max_length=30)
    customer_note = serializers.CharField(required=False, allow_blank=True, max_length=500)

    def validate_phone(self, value: str) -> str:
        return validate_algerian_phone(value)

    def validate(self, attrs):
        if attrs["delivery_type"] == Order.Delivery.HOME and not attrs.get("address", "").strip():
            raise serializers.ValidationError({"address": "L'adresse est requise pour la livraison à domicile."})
        return attrs


class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.IntegerField(read_only=True)
    image = serializers.SerializerMethodField()
    product_slug = serializers.CharField(source="product.slug", read_only=True, default=None)

    class Meta:
        model = OrderItem
        fields = [
            "id", "product", "product_slug", "variant", "product_name", "color_name", "size_label", "sku",
            "image", "unit_price", "quantity", "line_total",
        ]

    def get_image(self, obj) -> str | None:
        from django.core.files.storage import default_storage

        return default_storage.url(obj.image) if obj.image else None


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by = serializers.StringRelatedField()

    class Meta:
        model = OrderStatusHistory
        fields = ["from_status", "to_status", "note", "changed_by", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    wilaya_name = serializers.CharField(source="wilaya.name", read_only=True)
    wilaya_code = serializers.IntegerField(source="wilaya.code", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "number", "status", "status_label", "full_name", "phone", "email", "wilaya", "wilaya_name",
            "wilaya_code", "commune", "address", "delivery_type", "customer_note", "subtotal", "shipping_cost",
            "discount", "total", "coupon_code", "tracking_number", "items", "created_at",
        ]
