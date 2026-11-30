from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import FAQ, ContactMessage, HeroSlide, SiteSettings, StoreLocation, Testimonial

admin.site.site_header = "Boutique — administration"


@admin.register(SiteSettings)
class SiteSettingsAdmin(TranslationAdmin):
    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()


@admin.register(HeroSlide)
class HeroSlideAdmin(TranslationAdmin):
    list_display = ("title", "order", "is_active")
    list_editable = ("order", "is_active")


@admin.register(FAQ)
class FAQAdmin(TranslationAdmin):
    list_display = ("question", "order", "is_active")
    list_editable = ("order", "is_active")


@admin.register(StoreLocation)
class StoreLocationAdmin(TranslationAdmin):
    list_display = ("name", "phone", "order")


@admin.register(Testimonial)
class TestimonialAdmin(TranslationAdmin):
    list_display = ("name", "city", "rating", "is_active")


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "phone", "subject", "created_at", "is_read")
    list_filter = ("is_read",)
