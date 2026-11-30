from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.core.fields import BaseModelSerializer

from .models import Category, Color, Product, ProductImage, ProductVariant, Size


class CategorySerializer(BaseModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "is_featured", "product_count"]


class CategoryMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ["id", "name", "hex"]


class SizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Size
        fields = ["id", "label"]


class ProductImageSerializer(BaseModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt", "color"]


class VariantSerializer(serializers.ModelSerializer):
    price = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProductVariant
        fields = ["id", "sku", "color", "size", "stock", "price"]


def _active_variants(product: Product) -> list[ProductVariant]:
    return [v for v in product.variants.all() if v.is_active]


class ProductListSerializer(BaseModelSerializer):
    category = CategoryMiniSerializer(read_only=True)
    image = serializers.SerializerMethodField()
    hover_image = serializers.SerializerMethodField()
    colors = serializers.SerializerMethodField()
    sizes = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()
    is_on_sale = serializers.BooleanField(read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)
    rating_avg = serializers.FloatField(read_only=True, allow_null=True, default=None)
    rating_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Product
        fields = [
            "id", "slug", "name", "reference", "category", "price", "compare_at_price", "is_on_sale",
            "discount_percent", "is_new", "is_featured", "image", "hover_image", "colors", "sizes",
            "in_stock", "rating_avg", "rating_count",
        ]

    def _image_url(self, product: Product, index: int) -> str | None:
        images = list(product.images.all())
        return images[index].image.url if len(images) > index else None

    def get_image(self, obj) -> str | None:
        return self._image_url(obj, 0)

    def get_hover_image(self, obj) -> str | None:
        return self._image_url(obj, 1)

    @extend_schema_field(ColorSerializer(many=True))
    def get_colors(self, obj) -> list[dict]:
        seen: dict[int, dict] = {}
        for v in _active_variants(obj):
            if v.color and v.color_id not in seen:
                seen[v.color_id] = {"id": v.color.id, "name": v.color.name, "hex": v.color.hex}
        return list(seen.values())

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_sizes(self, obj) -> list[str]:
        labels = {v.size.label: v.size.order for v in _active_variants(obj) if v.size}
        return sorted(labels, key=lambda label: (labels[label], label))

    def get_in_stock(self, obj) -> bool:
        return any(v.stock > 0 for v in _active_variants(obj))


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    variants = serializers.SerializerMethodField()
    size_options = serializers.SerializerMethodField()
    color_options = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "description", "material", "images", "variants", "size_options", "color_options",
        ]

    @extend_schema_field(VariantSerializer(many=True))
    def get_variants(self, obj) -> list[dict]:
        return VariantSerializer(_active_variants(obj), many=True).data

    @extend_schema_field(ColorSerializer(many=True))
    def get_color_options(self, obj) -> list[dict]:
        return self.get_colors(obj)

    @extend_schema_field(SizeSerializer(many=True))
    def get_size_options(self, obj) -> list[dict]:
        sizes = {v.size.id: v.size for v in _active_variants(obj) if v.size}
        return [{"id": s.id, "label": s.label} for s in sorted(sizes.values(), key=lambda s: (s.order, s.label))]


class ProductNeighborSerializer(BaseModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["slug", "name", "price", "image"]

    def get_image(self, obj) -> str | None:
        first = obj.images.first()
        return first.image.url if first else None


class SearchSuggestionSerializer(serializers.Serializer):
    products = ProductNeighborSerializer(many=True)
    categories = CategoryMiniSerializer(many=True)


