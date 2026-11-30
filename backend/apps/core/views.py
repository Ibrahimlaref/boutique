from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import FAQ, HeroSlide, SiteSettings, StoreLocation, Testimonial
from .serializers import (
    ContactMessageSerializer,
    FAQSerializer,
    HeroSlideSerializer,
    SiteSettingsSerializer,
    StoreLocationSerializer,
    TestimonialSerializer,
)


class HealthView(APIView):
    """Liveness + database check for the hosting platform."""

    authentication_classes: list = []

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        from django.db import connection

        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
        except Exception:  # noqa: BLE001
            return Response({"status": "error", "database": "unreachable"}, status=503)
        return Response({"status": "ok"})


class SiteContentSerializer(serializers.Serializer):
    settings = SiteSettingsSerializer()
    slides = HeroSlideSerializer(many=True)
    faqs = FAQSerializer(many=True)
    stores = StoreLocationSerializer(many=True)
    testimonials = TestimonialSerializer(many=True)


class SiteContentView(APIView):
    """Everything the layout and home page need in one request."""

    @extend_schema(responses=SiteContentSerializer)
    def get(self, request):
        ctx = {"request": request}
        return Response(
            {
                "settings": SiteSettingsSerializer(SiteSettings.load(), context=ctx).data,
                "slides": HeroSlideSerializer(HeroSlide.objects.filter(is_active=True), many=True, context=ctx).data,
                "faqs": FAQSerializer(FAQ.objects.filter(is_active=True), many=True).data,
                "stores": StoreLocationSerializer(StoreLocation.objects.all(), many=True, context=ctx).data,
                "testimonials": TestimonialSerializer(Testimonial.objects.filter(is_active=True), many=True).data,
            }
        )


class ContactMessageCreateView(generics.CreateAPIView):
    serializer_class = ContactMessageSerializer
    throttle_scope = "forms"
    throttle_classes = [ScopedRateThrottle]
