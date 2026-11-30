from rest_framework import serializers

from .fields import BaseModelSerializer

from .models import FAQ, ContactMessage, HeroSlide, SiteSettings, StoreLocation, Testimonial
from .validators import HoneypotMixin, validate_algerian_phone


class SiteSettingsSerializer(BaseModelSerializer):
    class Meta:
        model = SiteSettings
        fields = [
            "brand_name", "tagline", "announcement", "phone_primary", "phone_secondary",
            "whatsapp_number", "email", "instagram_url", "tiktok_url", "facebook_url",
            "opening_hours", "free_shipping_threshold", "about_text", "privacy_text", "exchange_policy",
        ]


class HeroSlideSerializer(BaseModelSerializer):
    class Meta:
        model = HeroSlide
        fields = ["id", "title", "subtitle", "cta_label", "cta_link", "image"]


class FAQSerializer(BaseModelSerializer):
    class Meta:
        model = FAQ
        fields = ["id", "question", "answer"]


class StoreLocationSerializer(BaseModelSerializer):
    class Meta:
        model = StoreLocation
        fields = ["id", "name", "address", "phone", "hours", "map_url", "image"]


class TestimonialSerializer(BaseModelSerializer):
    class Meta:
        model = Testimonial
        fields = ["id", "name", "city", "rating", "text"]


class ContactMessageSerializer(HoneypotMixin, BaseModelSerializer):
    phone = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = ContactMessage
        fields = ["name", "phone", "email", "subject", "message", "website"]

    def validate_phone(self, value: str) -> str:
        return validate_algerian_phone(value) if value else value

    def create(self, validated_data):
        validated_data.pop("website", None)
        return super().create(validated_data)
