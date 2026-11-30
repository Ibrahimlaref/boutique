from django.contrib import admin
from modeltranslation.admin import TranslationAdmin

from .models import Commune, Wilaya


@admin.register(Wilaya)
class WilayaAdmin(TranslationAdmin):
    list_display = ("code", "name", "home_price", "desk_price", "delivery_days", "is_active")
    list_editable = ("home_price", "desk_price", "delivery_days", "is_active")
    search_fields = ("name_fr", "name_ar")


@admin.register(Commune)
class CommuneAdmin(TranslationAdmin):
    list_display = ("name", "wilaya")
    list_filter = ("wilaya",)
    search_fields = ("name_fr", "name_ar")
