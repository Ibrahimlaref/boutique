from django.contrib import admin
from modeltranslation.admin import TranslationAdmin, TranslationTabularInline

from .models import Category, Color, Product, ProductImage, ProductVariant, Size


@admin.register(Category)
class CategoryAdmin(TranslationAdmin):
    list_display = ("name", "slug", "order", "is_active", "is_featured")
    list_editable = ("order", "is_active", "is_featured")


@admin.register(Color)
class ColorAdmin(TranslationAdmin):
    list_display = ("name", "hex")


@admin.register(Size)
class SizeAdmin(admin.ModelAdmin):
    list_display = ("label", "order")


class ImageInline(TranslationTabularInline):
    model = ProductImage
    extra = 1


class VariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


@admin.register(Product)
class ProductAdmin(TranslationAdmin):
    list_display = ("name", "reference", "category", "price", "is_active", "is_featured", "sales_count")
    list_filter = ("category", "is_active", "is_featured", "is_new")
    search_fields = ("name_fr", "name_ar", "reference")
    inlines = [ImageInline, VariantInline]
