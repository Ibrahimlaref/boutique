from modeltranslation.translator import TranslationOptions, register

from .models import Commune, Wilaya


@register(Wilaya)
class WilayaTR(TranslationOptions):
    fields = ("name",)


@register(Commune)
class CommuneTR(TranslationOptions):
    fields = ("name",)
