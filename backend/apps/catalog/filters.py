import django_filters
from django.db.models import F, Q

from .models import Product


class CommaListFilter(django_filters.CharFilter):
    """?size=37,38 -> ['37', '38']"""

    def filter(self, qs, value):
        if not value:
            return qs
        values = [v.strip() for v in value.split(",") if v.strip()]
        return qs.filter(**{f"{self.field_name}__in": values}).distinct()


class ProductFilter(django_filters.FilterSet):
    ids = CommaListFilter(field_name="id")
    category = CommaListFilter(field_name="category__slug")
    size = CommaListFilter(field_name="variants__size__label")
    color = CommaListFilter(field_name="variants__color_id")
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    on_sale = django_filters.BooleanFilter(method="filter_on_sale")
    in_stock = django_filters.BooleanFilter(method="filter_in_stock")
    is_new = django_filters.BooleanFilter()
    is_featured = django_filters.BooleanFilter()

    class Meta:
        model = Product
        fields = ["ids", "category", "size", "color", "min_price", "max_price", "on_sale", "in_stock", "is_new", "is_featured"]

    def filter_on_sale(self, qs, name, value):
        cond = Q(compare_at_price__isnull=False, compare_at_price__gt=F("price"))
        return qs.filter(cond) if value else qs.exclude(cond)

    def filter_in_stock(self, qs, name, value):
        cond = Q(variants__stock__gt=0, variants__is_active=True)
        return qs.filter(cond).distinct() if value else qs.exclude(cond)
