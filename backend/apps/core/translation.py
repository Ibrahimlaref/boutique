from modeltranslation.translator import TranslationOptions, register

from .models import FAQ, HeroSlide, SiteSettings, StoreLocation, Testimonial


@register(SiteSettings)
class SiteSettingsTR(TranslationOptions):
    fields = ("tagline", "announcement", "opening_hours", "about_text", "privacy_text", "exchange_policy")


@register(HeroSlide)
class HeroSlideTR(TranslationOptions):
    fields = ("title", "subtitle", "cta_label")


@register(FAQ)
class FAQTR(TranslationOptions):
    fields = ("question", "answer")


@register(StoreLocation)
class StoreLocationTR(TranslationOptions):
    fields = ("name", "address", "hours")


@register(Testimonial)
class TestimonialTR(TranslationOptions):
    fields = ("text",)
