from datetime import timedelta

from django.db.models import Count, F, Q, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, parsers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.catalog.models import Category, Color, Product, ProductImage, ProductVariant, Size
from apps.claims.models import Claim
from apps.core.models import FAQ, ContactMessage, HeroSlide, SiteSettings, StoreLocation, Testimonial
from apps.core.permissions import IsStaff
from apps.orders import services
from apps.orders.models import Order, OrderItem
from apps.promotions.models import Coupon
from apps.reviews.models import Review
from apps.shipping.models import Wilaya

from . import serializers as s

ACTIVE_STATUSES = [Order.Status.NEW, Order.Status.CONFIRMED, Order.Status.SHIPPED, Order.Status.DELIVERED]
LOW_STOCK = 2


class StaffMixin:
    permission_classes = [IsStaff]


class StaffModelViewSet(StaffMixin, viewsets.ModelViewSet):
    parser_classes = [parsers.JSONParser, parsers.MultiPartParser, parsers.FormParser]


class StatsView(StaffMixin, APIView):
    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        now = timezone.localtime()
        today = now.date()
        since = now - timedelta(days=30)
        orders = Order.objects.all()
        active = orders.filter(status__in=ACTIVE_STATUSES)

        daily = (
            active.filter(created_at__gte=now - timedelta(days=13))
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(orders=Count("id"), revenue=Sum("total"))
            .order_by("day")
        )
        by_day = {row["day"]: row for row in daily}
        series = []
        for i in range(13, -1, -1):
            d = today - timedelta(days=i)
            row = by_day.get(d, {})
            series.append({"date": d.isoformat(), "orders": row.get("orders", 0), "revenue": row.get("revenue") or 0})

        top = (
            OrderItem.objects.filter(order__created_at__gte=since, order__status__in=ACTIVE_STATUSES)
            .values("product_id", "product_name")
            .annotate(units=Sum("quantity"), revenue=Sum(F("quantity") * F("unit_price")))
            .order_by("-units")[:5]
        )
        return Response(
            {
                "orders_today": orders.filter(created_at__date=today).count(),
                "pending_orders": orders.filter(status=Order.Status.NEW).count(),
                "revenue_30d": active.filter(created_at__gte=since).aggregate(v=Sum("total"))["v"] or 0,
                "delivered_revenue_30d": orders.filter(
                    status=Order.Status.DELIVERED, created_at__gte=since
                ).aggregate(v=Sum("total"))["v"] or 0,
                "orders_30d": active.filter(created_at__gte=since).count(),
                "customers": User.objects.filter(is_staff=False).count(),
                "low_stock_variants": ProductVariant.objects.filter(
                    is_active=True, product__is_active=True, stock__lte=LOW_STOCK
                ).count(),
                "open_claims": Claim.objects.exclude(status="resolved").count(),
                "pending_reviews": Review.objects.filter(is_approved=False).count(),
                "unread_messages": ContactMessage.objects.filter(is_read=False).count(),
                "status_counts": {
                    row["status"]: row["n"] for row in orders.values("status").annotate(n=Count("id"))
                },
                "daily": series,
                "top_products": list(top),
            }
        )


class OrderAdminViewSet(StaffMixin, mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                        viewsets.GenericViewSet):
    serializer_class = s.AdminOrderSerializer
    filterset_fields = ["status", "wilaya", "delivery_type"]
    search_fields = ["number", "phone", "full_name", "commune"]
    ordering_fields = ["created_at", "total", "status"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return Order.objects.select_related("wilaya", "user").prefetch_related("items__product", "history__changed_by")

    @extend_schema(request=s.StatusChangeSerializer, responses=s.AdminOrderSerializer)
    @action(detail=True, methods=["post"], url_path="status")
    def set_status(self, request, pk=None):
        ser = s.StatusChangeSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        services.change_status(self.get_object(), ser.validated_data["status"], by=request.user,
                               note=ser.validated_data.get("note", ""))
        return Response(self.get_serializer(self.get_queryset().get(pk=pk)).data)


class ProductAdminViewSet(StaffModelViewSet):
    serializer_class = s.AdminProductSerializer
    filterset_fields = ["category", "is_active", "is_featured", "is_new"]
    search_fields = ["name_fr", "name_ar", "reference", "variants__sku"]
    ordering_fields = ["created_at", "price", "sales_count", "total_stock"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return (
            Product.objects.select_related("category")
            .prefetch_related("images", "variants")
            .annotate(total_stock=Sum("variants__stock", filter=Q(variants__is_active=True)))
        )

    def get_serializer(self, *args, **kwargs):
        # variants arrive as JSON even when the request is multipart
        data = kwargs.get("data")
        if data is not None and hasattr(data, "getlist") and isinstance(data.get("variants"), str):
            import json

            mutable = {k: data.get(k) for k in data.keys()}
            mutable["variants"] = json.loads(mutable["variants"])
            kwargs["data"] = mutable
        return super().get_serializer(*args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        product = self.get_object()
        if OrderItem.objects.filter(product=product).exists():
            product.is_active = False
            product.save(update_fields=["is_active"])
            return Response({"detail": "Produit lié à des commandes : il a été désactivé."}, status=status.HTTP_200_OK)
        return super().destroy(request, *args, **kwargs)

    @extend_schema(request=s.AdminImageSerializer, responses={201: s.AdminImageSerializer})
    @action(detail=True, methods=["post"], parser_classes=[parsers.MultiPartParser, parsers.FormParser])
    def images(self, request, pk=None):
        product = self.get_object()
        ser = s.AdminImageSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        order = ser.validated_data.get("order") or product.images.count()
        ser.save(product=product, order=order)
        return Response(ser.data, status=status.HTTP_201_CREATED)


class ProductImageAdminViewSet(StaffMixin, mixins.UpdateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    queryset = ProductImage.objects.all()
    serializer_class = s.AdminImageSerializer


class CategoryAdminViewSet(StaffModelViewSet):
    serializer_class = s.AdminCategorySerializer
    pagination_class = None
    ordering = ["order", "id"]

    def get_queryset(self):
        return Category.objects.annotate(product_count=Count("products"))

    def destroy(self, request, *args, **kwargs):
        if self.get_object().products.exists():
            return Response({"detail": "Cette catégorie contient des produits."}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)


class ColorAdminViewSet(StaffModelViewSet):
    queryset = Color.objects.all()
    serializer_class = s.AdminColorSerializer
    pagination_class = None


class SizeAdminViewSet(StaffModelViewSet):
    queryset = Size.objects.all()
    serializer_class = s.AdminSizeSerializer
    pagination_class = None


class WilayaAdminViewSet(StaffMixin, mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    queryset = Wilaya.objects.all()
    serializer_class = s.AdminWilayaSerializer
    pagination_class = None
    filter_backends: list = []

    @action(detail=False, methods=["post"])
    def bulk(self, request):
        """Body: [{id, home_price, desk_price, delivery_days, is_active}, ...]"""
        updated = 0
        for row in request.data if isinstance(request.data, list) else []:
            wilaya = Wilaya.objects.filter(pk=row.get("id")).first()
            if not wilaya:
                continue
            ser = s.AdminWilayaSerializer(wilaya, data=row, partial=True)
            ser.is_valid(raise_exception=True)
            ser.save()
            updated += 1
        return Response({"updated": updated})


class CouponAdminViewSet(StaffModelViewSet):
    queryset = Coupon.objects.all()
    serializer_class = s.AdminCouponSerializer
    search_fields = ["code", "description"]
    pagination_class = None


class ReviewAdminViewSet(StaffMixin, mixins.ListModelMixin, mixins.UpdateModelMixin, mixins.DestroyModelMixin,
                         viewsets.GenericViewSet):
    queryset = Review.objects.select_related("product")
    serializer_class = s.AdminReviewSerializer
    filterset_fields = ["is_approved", "rating"]
    search_fields = ["author_name", "comment", "product__name_fr"]


class ClaimAdminViewSet(StaffMixin, mixins.ListModelMixin, mixins.UpdateModelMixin, viewsets.GenericViewSet):
    queryset = Claim.objects.all()
    serializer_class = s.AdminClaimSerializer
    filterset_fields = ["status", "claim_type"]
    search_fields = ["full_name", "phone", "order_number"]


class MessageAdminViewSet(StaffMixin, mixins.ListModelMixin, mixins.UpdateModelMixin, mixins.DestroyModelMixin,
                          viewsets.GenericViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = s.AdminMessageSerializer
    filterset_fields = ["is_read"]


class SlideAdminViewSet(StaffModelViewSet):
    queryset = HeroSlide.objects.all()
    serializer_class = s.AdminSlideSerializer
    pagination_class = None


class FAQAdminViewSet(StaffModelViewSet):
    queryset = FAQ.objects.all()
    serializer_class = s.AdminFAQSerializer
    pagination_class = None


class StoreAdminViewSet(StaffModelViewSet):
    queryset = StoreLocation.objects.all()
    serializer_class = s.AdminStoreSerializer
    pagination_class = None


class TestimonialAdminViewSet(StaffModelViewSet):
    queryset = Testimonial.objects.all()
    serializer_class = s.AdminTestimonialSerializer
    pagination_class = None


class CustomerAdminViewSet(StaffMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = s.AdminCustomerSerializer
    search_fields = ["email", "first_name", "last_name", "phone"]

    def get_queryset(self):
        return User.objects.filter(is_staff=False).annotate(
            order_count=Count("orders"),
            total_spent=Sum("orders__total", filter=Q(orders__status=Order.Status.DELIVERED)),
        ).order_by("-date_joined")


class SettingsAdminView(StaffMixin, APIView):
    @extend_schema(responses=s.AdminSettingsSerializer)
    def get(self, request):
        return Response(s.AdminSettingsSerializer(SiteSettings.load()).data)

    @extend_schema(request=s.AdminSettingsSerializer, responses=s.AdminSettingsSerializer)
    def patch(self, request):
        ser = s.AdminSettingsSerializer(SiteSettings.load(), data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)
