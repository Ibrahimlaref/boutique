from django.db import models
from django.db.models import Avg, Count, FloatField, IntegerField, OuterRef, Subquery, Sum
from django.db.models.functions import Coalesce
from django.utils.text import slugify

from apps.core.models import TimeStampedModel


def unique_slug(instance, value: str, field: str = "slug") -> str:
    base = slugify(value)[:180] or "item"
    slug, n = base, 2
    model = type(instance)
    while model.objects.filter(**{field: slug}).exclude(pk=instance.pk).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


class Category(models.Model):
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=100, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to="categories/", blank=True)
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False, help_text="Shown as a large tile on the home page")

    class Meta:
        ordering = ["order", "id"]
        verbose_name_plural = "categories"

    def __str__(self) -> str:
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, self.name_fr or self.name)
        super().save(*args, **kwargs)


class Color(models.Model):
    name = models.CharField(max_length=40)
    hex = models.CharField(max_length=7, default="#000000")

    class Meta:
        ordering = ["id"]

    def __str__(self) -> str:
        return self.name


class Size(models.Model):
    label = models.CharField(max_length=10, unique=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "label"]

    def __str__(self) -> str:
        return self.label


class ProductQuerySet(models.QuerySet):
    def active(self):
        return self.filter(is_active=True, category__is_active=True)

    def with_stats(self):
        """Annotate stock and rating with subqueries (avoids join row multiplication)."""
        from apps.reviews.models import Review

        stock = (
            ProductVariant.objects.filter(product=OuterRef("pk"), is_active=True)
            .values("product")
            .annotate(s=Sum("stock"))
            .values("s")
        )
        approved = Review.objects.filter(product=OuterRef("pk"), is_approved=True).values("product")
        return self.annotate(
            total_stock=Coalesce(Subquery(stock, output_field=IntegerField()), 0),
            rating_avg=Subquery(approved.annotate(a=Avg("rating")).values("a"), output_field=FloatField()),
            rating_count=Coalesce(
                Subquery(approved.annotate(c=Count("id")).values("c"), output_field=IntegerField()), 0
            ),
        )


class Product(TimeStampedModel):
    name = models.CharField(max_length=160)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    reference = models.CharField(max_length=40, blank=True, help_text="Model code, e.g. BT-149")
    category = models.ForeignKey(Category, related_name="products", on_delete=models.PROTECT)
    description = models.TextField(blank=True)
    material = models.CharField(max_length=120, blank=True)
    price = models.PositiveIntegerField(help_text="Price in DA")
    compare_at_price = models.PositiveIntegerField(null=True, blank=True, help_text="Old price (DA) for sales")
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    is_new = models.BooleanField(default=False)
    sales_count = models.PositiveIntegerField(default=0, editable=False)

    objects = ProductQuerySet.as_manager()

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["is_active", "-created_at"]), models.Index(fields=["price"])]

    def __str__(self) -> str:
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(self, f"{self.name_fr or self.name} {self.reference}".strip())
        super().save(*args, **kwargs)

    @property
    def is_on_sale(self) -> bool:
        return bool(self.compare_at_price and self.compare_at_price > self.price)

    @property
    def discount_percent(self) -> int:
        if not self.is_on_sale:
            return 0
        return round(100 * (self.compare_at_price - self.price) / self.compare_at_price)


class ProductImage(models.Model):
    product = models.ForeignKey(Product, related_name="images", on_delete=models.CASCADE)
    image = models.ImageField(upload_to="products/")
    alt = models.CharField(max_length=160, blank=True)
    color = models.ForeignKey(Color, null=True, blank=True, on_delete=models.SET_NULL)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self) -> str:
        return f"{self.product} #{self.order}"


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, related_name="variants", on_delete=models.CASCADE)
    color = models.ForeignKey(Color, null=True, blank=True, on_delete=models.PROTECT)
    size = models.ForeignKey(Size, null=True, blank=True, on_delete=models.PROTECT)
    sku = models.CharField(max_length=60, unique=True)
    stock = models.PositiveIntegerField(default=0)
    price_override = models.PositiveIntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["color_id", "size__order"]
        constraints = [
            models.UniqueConstraint(fields=["product", "color", "size"], name="unique_variant_combo"),
        ]

    def __str__(self) -> str:
        parts = [str(self.product)]
        if self.color:
            parts.append(str(self.color))
        if self.size:
            parts.append(str(self.size))
        return " / ".join(parts)

    @property
    def price(self) -> int:
        return self.price_override or self.product.price
