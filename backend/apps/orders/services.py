"""Order domain logic. All money is recomputed here from the database, never trusted from the client."""

from dataclasses import dataclass, field

from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import ValidationError

from apps.catalog.models import Product, ProductVariant
from apps.core.models import SiteSettings
from apps.promotions.models import Coupon
from apps.shipping.models import Wilaya

from .models import Order, OrderItem, OrderStatusHistory

MAX_QTY_PER_LINE = 10


@dataclass
class Line:
    variant: ProductVariant
    quantity: int

    @property
    def unit_price(self) -> int:
        return self.variant.price

    @property
    def total(self) -> int:
        return self.unit_price * self.quantity


@dataclass
class Quote:
    lines: list[Line]
    subtotal: int
    shipping_cost: int
    discount: int
    total: int
    coupon: Coupon | None = None
    coupon_error: str | None = None
    free_shipping_applied: bool = False
    warnings: list[str] = field(default_factory=list)


def _merge_items(items: list[dict]) -> dict[int, int]:
    merged: dict[int, int] = {}
    for item in items:
        vid, qty = int(item["variant"]), int(item["quantity"])
        merged[vid] = merged.get(vid, 0) + qty
    return merged


def build_lines(items: list[dict], *, lock: bool = False) -> list[Line]:
    if not items:
        raise ValidationError({"items": "Votre panier est vide."})
    merged = _merge_items(items)
    qs = ProductVariant.objects.select_related("product", "color", "size").filter(
        pk__in=merged.keys(), is_active=True, product__is_active=True
    )
    if lock:
        qs = qs.select_for_update(of=("self",))
    variants = {v.pk: v for v in qs}
    lines, errors = [], []
    for vid, qty in merged.items():
        variant = variants.get(vid)
        if variant is None:
            errors.append("Un article de votre panier n'est plus disponible.")
            continue
        if qty < 1 or qty > MAX_QTY_PER_LINE:
            errors.append(f"Quantité invalide pour {variant}.")
            continue
        if qty > variant.stock:
            errors.append(
                f"Stock insuffisant pour {variant} (disponible : {variant.stock})."
                if variant.stock
                else f"{variant} est en rupture de stock."
            )
            continue
        lines.append(Line(variant, qty))
    if errors:
        raise ValidationError({"items": errors})
    return lines


def resolve_coupon(code: str | None, subtotal: int) -> tuple[Coupon | None, str | None]:
    if not code:
        return None, None
    coupon = Coupon.objects.filter(code=code.strip().upper()).first()
    if coupon is None:
        return None, "Code promo invalide."
    error = coupon.check_usable(subtotal)
    return (None, error) if error else (coupon, None)


def compute_quote(items: list[dict], wilaya: Wilaya | None, delivery_type: str, coupon_code: str | None = None,
                  *, lock: bool = False) -> Quote:
    lines = build_lines(items, lock=lock)
    subtotal = sum(line.total for line in lines)
    coupon, coupon_error = resolve_coupon(coupon_code, subtotal)
    discount = coupon.discount_for(subtotal) if coupon else 0

    shipping_cost, free = 0, False
    if wilaya is not None:
        price = wilaya.price_for(delivery_type)
        if price is None:
            raise ValidationError({"delivery_type": "Le stop-desk n'est pas disponible pour cette wilaya."})
        threshold = SiteSettings.load().free_shipping_threshold
        if coupon and coupon.free_shipping:
            free = True
        elif threshold and subtotal >= threshold and delivery_type == Order.Delivery.HOME:
            free = True
        shipping_cost = 0 if free else price

    return Quote(
        lines=lines,
        subtotal=subtotal,
        shipping_cost=shipping_cost,
        discount=discount,
        total=subtotal - discount + shipping_cost,
        coupon=coupon,
        coupon_error=coupon_error,
        free_shipping_applied=free,
    )


@transaction.atomic
def create_order(data: dict, *, user=None, ip: str | None = None) -> Order:
    """Create an order, decrement stock and consume the coupon in one transaction."""
    wilaya: Wilaya = data["wilaya"]
    quote = compute_quote(
        data["items"], wilaya, data["delivery_type"], data.get("coupon_code"), lock=True
    )
    if data.get("coupon_code") and quote.coupon_error:
        raise ValidationError({"coupon_code": quote.coupon_error})

    order = Order.objects.create(
        user=user if user and user.is_authenticated else None,
        full_name=data["full_name"],
        phone=data["phone"],
        email=data.get("email", ""),
        wilaya=wilaya,
        commune=data["commune"],
        address=data.get("address", ""),
        delivery_type=data["delivery_type"],
        customer_note=data.get("customer_note", ""),
        subtotal=quote.subtotal,
        shipping_cost=quote.shipping_cost,
        discount=quote.discount,
        total=quote.total,
        coupon=quote.coupon,
        coupon_code=quote.coupon.code if quote.coupon else "",
        ip_address=ip,
    )

    items = []
    for line in quote.lines:
        v = line.variant
        first_image = v.product.images.filter(color=v.color).first() or v.product.images.first()
        items.append(
            OrderItem(
                order=order,
                product=v.product,
                variant=v,
                product_name=v.product.name,
                color_name=v.color.name if v.color else "",
                size_label=v.size.label if v.size else "",
                sku=v.sku,
                image=first_image.image.name if first_image else "",
                unit_price=line.unit_price,
                quantity=line.quantity,
            )
        )
        ProductVariant.objects.filter(pk=v.pk).update(stock=F("stock") - line.quantity)
        Product.objects.filter(pk=v.product_id).update(sales_count=F("sales_count") + line.quantity)
    OrderItem.objects.bulk_create(items)

    if quote.coupon:
        Coupon.objects.filter(pk=quote.coupon.pk).update(used_count=F("used_count") + 1)

    OrderStatusHistory.objects.create(order=order, to_status=order.status, note="Commande passée")
    return order


@transaction.atomic
def change_status(order: Order, new_status: str, *, by=None, note: str = "") -> Order:
    order = Order.objects.select_for_update().get(pk=order.pk)
    old = order.status
    if new_status == old:
        return order
    if new_status not in Order.Status.values:
        raise ValidationError({"status": "Statut inconnu."})

    released = Order.RELEASED_STATUSES
    if new_status in released and old not in released:
        _restock(order, +1)
    elif old in released and new_status not in released:
        _restock(order, -1)

    order.status = new_status
    order.save(update_fields=["status", "updated_at"])
    OrderStatusHistory.objects.create(order=order, from_status=old, to_status=new_status, note=note, changed_by=by)
    return order


def _restock(order: Order, direction: int) -> None:
    """direction=+1 puts items back in stock, -1 takes them out again."""
    for item in order.items.select_related("variant"):
        if not item.variant_id:
            continue
        variant = ProductVariant.objects.select_for_update().get(pk=item.variant_id)
        if direction < 0 and variant.stock < item.quantity:
            raise ValidationError({"status": f"Stock insuffisant pour réactiver : {variant}."})
        variant.stock = variant.stock + direction * item.quantity
        variant.save(update_fields=["stock"])
