"""Staff serializers: expose both language columns (xxx_fr / xxx_ar) for every translated field."""

from django.db import transaction
from rest_framework import serializers

from apps.accounts.models import User
from apps.catalog.models import Category, Color, Product, ProductImage, ProductVariant, Size
from apps.claims.models import Claim
from apps.core.fields import BaseModelSerializer
from apps.core.models import FAQ, ContactMessage, HeroSlide, SiteSettings, StoreLocation, Testimonial
from apps.orders.models import Order
from apps.orders.serializers import OrderSerializer, OrderStatusHistorySerializer
from apps.promotions.models import Coupon
from apps.reviews.models import Review
from apps.shipping.models import Wilaya


def tr(*fields: str) -> list[str]:
    return [f"{f}_{lang}" for f in fields for lang in ("fr", "ar")]


class AdminOrderSerializer(OrderSerializer):
    history = OrderStatusHistorySerializer(many=True, read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True, default=None)

    class Meta(OrderSerializer.Meta):
        fields = OrderSerializer.Meta.fields + ["admin_note", "history", "user_email", "ip_address", "updated_at"]
        read_only_fields = [
            "number", "status", "subtotal", "shipping_cost", "discount", "total", "coupon_code", "ip_address",
        ]


class StatusChangeSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)


class AdminCategorySerializer(BaseModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "slug", *tr("name", "description"), "image", "order", "is_active", "is_featured", "product_count"]
        extra_kwargs = {"slug": {"required": False}, "name_ar": {"required": False}}


class AdminColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ["id", *tr("name"), "hex"]


class AdminSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Size
        fields = ["id", "label", "order"]


class AdminImageSerializer(BaseModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "product", "image", *tr("alt"), "color", "order"]
        extra_kwargs = {"product": {"required": False}}


class AdminVariantSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    sku = serializers.CharField(max_length=60, required=False, allow_blank=True)

    class Meta:
        model = ProductVariant
        fields = ["id", "color", "size", "sku", "stock", "price_override", "is_active"]
        validators: list = []  # uniqueness handled in the product serializer


class AdminProductSerializer(BaseModelSerializer):
    images = AdminImageSerializer(many=True, read_only=True)
    variants = AdminVariantSerializer(many=True, required=False)
    category_name = serializers.CharField(source="category.name", read_only=True)
    total_stock = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Product
        fields = [
            "id", "slug", *tr("name", "description", "material"), "reference", "category", "category_name",
            "price", "compare_at_price", "is_active", "is_featured", "is_new", "sales_count", "total_stock",
            "images", "variants", "created_at",
        ]
        read_only_fields = ["sales_count", "created_at"]
        extra_kwargs = {"slug": {"required": False}}

    def validate_variants(self, variants):
        combos = set()
        for v in variants:
            key = (v.get("color") and v["color"].pk, v.get("size") and v["size"].pk)
            if key in combos:
                raise serializers.ValidationError("Deux variantes ont la même couleur et la même taille.")
            combos.add(key)
        return variants

    @transaction.atomic
    def create(self, validated_data):
        variants = validated_data.pop("variants", [])
        product = super().create(validated_data)
        self._sync_variants(product, variants)
        return product

    @transaction.atomic
    def update(self, instance, validated_data):
        variants = validated_data.pop("variants", None)
        product = super().update(instance, validated_data)
        if variants is not None:
            self._sync_variants(product, variants)
        return product

    def _sync_variants(self, product: Product, variants: list[dict]) -> None:
        """Upsert by id; variants missing from the payload are deactivated (kept for order history)."""
        keep = []
        for data in variants:
            vid = data.pop("id", None)
            if not data.get("sku"):
                parts = [product.reference or f"P{product.pk}"]
                if data.get("color"):
                    parts.append(data["color"].name_fr[:3].upper())
                if data.get("size"):
                    parts.append(data["size"].label)
                data["sku"] = "-".join(parts)
            variant = product.variants.filter(pk=vid).first() if vid else None
            if variant is None:
                variant = product.variants.filter(color=data.get("color"), size=data.get("size")).first()
            if variant:
                for k, val in data.items():
                    setattr(variant, k, val)
                variant.save()
            else:
                variant = ProductVariant.objects.create(product=product, **data)
            keep.append(variant.pk)
        product.variants.exclude(pk__in=keep).update(is_active=False)


class AdminWilayaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Wilaya
        fields = ["id", "code", *tr("name"), "home_price", "desk_price", "delivery_days", "is_active"]
        read_only_fields = ["code"]


class AdminCouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = [
            "id", "code", "description", "discount_type", "value", "free_shipping", "min_subtotal", "max_uses",
            "used_count", "starts_at", "ends_at", "is_active", "created_at",
        ]
        read_only_fields = ["used_count", "created_at"]

    def validate(self, attrs):
        dtype = attrs.get("discount_type", getattr(self.instance, "discount_type", Coupon.PERCENT))
        value = attrs.get("value", getattr(self.instance, "value", 0))
        if dtype == Coupon.PERCENT and not 1 <= value <= 100:
            raise serializers.ValidationError({"value": "Le pourcentage doit être entre 1 et 100."})
        return attrs


class AdminReviewSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    product_slug = serializers.CharField(source="product.slug", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id", "product", "product_name", "product_slug", "author_name", "city", "rating", "title", "comment",
            "is_verified", "is_approved", "created_at",
        ]
        read_only_fields = ["product", "author_name", "rating", "title", "comment", "is_verified", "created_at"]


class AdminClaimSerializer(serializers.ModelSerializer):
    class Meta:
        model = Claim
        fields = ["id", "claim_type", "order_number", "full_name", "phone", "message", "status", "admin_note", "created_at"]
        read_only_fields = ["claim_type", "order_number", "full_name", "phone", "message", "created_at"]


class AdminMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "phone", "email", "subject", "message", "is_read", "created_at"]
        read_only_fields = ["name", "phone", "email", "subject", "message", "created_at"]


class AdminSlideSerializer(BaseModelSerializer):
    class Meta:
        model = HeroSlide
        fields = ["id", *tr("title", "subtitle", "cta_label"), "cta_link", "image", "order", "is_active"]


class AdminFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ["id", *tr("question", "answer"), "order", "is_active"]


class AdminStoreSerializer(BaseModelSerializer):
    class Meta:
        model = StoreLocation
        fields = ["id", *tr("name", "address", "hours"), "phone", "map_url", "image", "order"]


class AdminTestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = ["id", "name", "city", "rating", *tr("text"), "order", "is_active"]


class AdminSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = [
            "brand_name", *tr("tagline", "announcement", "opening_hours", "about_text", "privacy_text", "exchange_policy"),
            "phone_primary", "phone_secondary", "whatsapp_number", "email", "instagram_url", "tiktok_url",
            "facebook_url", "free_shipping_threshold",
        ]


class AdminCustomerSerializer(serializers.ModelSerializer):
    order_count = serializers.IntegerField(read_only=True)
    total_spent = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "phone", "date_joined", "order_count", "total_spent"]
