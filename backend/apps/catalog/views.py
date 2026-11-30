from django.db.models import Count, Prefetch, Q
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .filters import ProductFilter
from .models import Category, Color, Product, ProductImage, ProductVariant, Size
from .serializers import (
    CategoryMiniSerializer,
    CategorySerializer,
    ColorSerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ProductNeighborSerializer,
    SearchSuggestionSerializer,
    SizeSerializer,
)

SEARCH_FIELDS = ["name_fr", "name_ar", "reference", "category__name_fr", "category__name_ar"]


def product_queryset():
    return (
        Product.objects.active()
        .with_stats()
        .select_related("category")
        .prefetch_related(
            Prefetch("images", queryset=ProductImage.objects.order_by("order", "id")),
            Prefetch("variants", queryset=ProductVariant.objects.select_related("color", "size")),
        )
    )


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CategorySerializer
    lookup_field = "slug"
    pagination_class = None
    filter_backends: list = []

    def get_queryset(self):
        return Category.objects.filter(is_active=True).annotate(
            product_count=Count("products", filter=Q(products__is_active=True))
        )


class ColorViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Color.objects.all()
    serializer_class = ColorSerializer
    pagination_class = None
    filter_backends: list = []


class SizeViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Size.objects.all()
    serializer_class = SizeSerializer
    pagination_class = None
    filter_backends: list = []


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    filterset_class = ProductFilter
    search_fields = SEARCH_FIELDS
    ordering_fields = ["price", "created_at", "sales_count", "rating_avg"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return product_queryset()

    def get_serializer_class(self):
        return ProductDetailSerializer if self.action == "retrieve" else ProductListSerializer

    @action(detail=True)
    def related(self, request, slug=None):
        product = self.get_object()
        qs = (
            product_queryset()
            .filter(category=product.category)
            .exclude(pk=product.pk)
            .order_by("-sales_count", "-created_at")[:8]
        )
        return Response(ProductListSerializer(qs, many=True, context={"request": request}).data)

    @extend_schema(responses={200: ProductNeighborSerializer(many=True)})
    @action(detail=True)
    def neighbors(self, request, slug=None):
        """Previous / next product in the same category (by creation date)."""
        product = self.get_object()
        base = Product.objects.active().filter(category=product.category)
        prev_p = base.filter(created_at__gt=product.created_at).order_by("created_at").first()
        next_p = base.filter(created_at__lt=product.created_at).order_by("-created_at").first()
        ser = lambda p: ProductNeighborSerializer(p).data if p else None  # noqa: E731
        return Response({"previous": ser(prev_p), "next": ser(next_p)})


class SearchSuggestView(APIView):
    """Live search used by the header overlay."""

    @extend_schema(parameters=[OpenApiParameter("q", str)], responses=SearchSuggestionSerializer)
    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        if len(q) < 2:
            return Response({"products": [], "categories": []})
        products = Product.objects.active().prefetch_related("images")
        cond = Q()
        for term in q.split()[:5]:
            term_q = Q()
            for f in SEARCH_FIELDS:
                term_q |= Q(**{f"{f}__icontains": term})
            cond &= term_q
        products = products.filter(cond).distinct()[:6]
        categories = Category.objects.filter(
            Q(name_fr__icontains=q) | Q(name_ar__icontains=q), is_active=True
        )[:4]
        return Response(
            {
                "products": ProductNeighborSerializer(products, many=True).data,
                "categories": CategoryMiniSerializer(categories, many=True).data,
            }
        )
