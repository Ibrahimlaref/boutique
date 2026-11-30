from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.core.validators import normalize_phone

from . import services
from .models import Order
from .serializers import OrderCreateSerializer, OrderSerializer, QuoteRequestSerializer, QuoteResponseSerializer


def client_ip(request) -> str | None:
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    return forwarded.split(",")[0].strip() if forwarded else request.META.get("REMOTE_ADDR")


def order_queryset():
    return Order.objects.select_related("wilaya").prefetch_related("items__product")


class QuoteView(APIView):
    """Price a cart (subtotal, shipping, coupon) without creating an order."""

    @extend_schema(request=QuoteRequestSerializer, responses=QuoteResponseSerializer)
    def post(self, request):
        ser = QuoteRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        d = ser.validated_data
        quote = services.compute_quote(d["items"], d.get("wilaya"), d["delivery_type"], d.get("coupon_code"))
        return Response(
            {
                "lines": [
                    {
                        "variant": line.variant.pk,
                        "quantity": line.quantity,
                        "unit_price": line.unit_price,
                        "total": line.total,
                        "stock": line.variant.stock,
                    }
                    for line in quote.lines
                ],
                "subtotal": quote.subtotal,
                "shipping_cost": quote.shipping_cost,
                "discount": quote.discount,
                "total": quote.total,
                "coupon_code": quote.coupon.code if quote.coupon else None,
                "coupon_error": quote.coupon_error,
                "free_shipping_applied": quote.free_shipping_applied,
            }
        )


class OrderCreateView(APIView):
    throttle_scope = "orders"
    throttle_classes = [ScopedRateThrottle]

    @extend_schema(request=OrderCreateSerializer, responses={201: OrderSerializer})
    def post(self, request):
        ser = OrderCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        order = services.create_order(ser.validated_data, user=request.user, ip=client_ip(request))
        order = order_queryset().get(pk=order.pk)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderLookupView(APIView):
    """Guest order lookup (success page, tracking): order number + phone must match."""

    throttle_scope = "forms"
    throttle_classes = [ScopedRateThrottle]

    @extend_schema(parameters=[OpenApiParameter("phone", str, required=True)], responses=OrderSerializer)
    def get(self, request, number: str):
        phone = normalize_phone(request.query_params.get("phone", ""))
        order = order_queryset().filter(number__iexact=number, phone=phone).first()
        if not order:
            return Response({"detail": "Commande introuvable."}, status=status.HTTP_404_NOT_FOUND)
        return Response(OrderSerializer(order).data)


class MyOrdersView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends: list = []

    def get_queryset(self):
        return order_queryset().filter(user=self.request.user)
