from modeltranslation.translator import TranslationOptions, register

from .models import Category, Color, Product, ProductImage


@register(Category)
class CategoryTR(TranslationOptions):
    fields = ("name", "description")


@register(Color)
class ColorTR(TranslationOptions):
    fields = ("name",)


@register(Product)
class ProductTR(TranslationOptions):
    fields = ("name", "description", "material")


@register(ProductImage)
class ProductImageTR(TranslationOptions):
    fields = ("alt",)
