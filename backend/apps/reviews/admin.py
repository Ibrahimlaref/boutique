from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("product", "author_name", "rating", "is_verified", "is_approved", "created_at")
    list_filter = ("is_approved", "is_verified", "rating")
    list_editable = ("is_approved",)
