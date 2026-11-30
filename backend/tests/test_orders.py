import pytest

from apps.core.models import SiteSettings
from apps.orders.models import Order
from apps.orders.services import change_status

from .conftest import order_payload

pytestmark = pytest.mark.django_db


def test_quote_computes_subtotal_shipping_and_coupon(api, variant, wilaya, coupon):
    r = api.post("/api/orders/quote/", {
        "items": [{"variant": variant.pk, "quantity": 2}], "wilaya": wilaya.pk,
        "delivery_type": "desk", "coupon_code": "promo10",
    }, format="json")
    assert r.status_code == 200, r.data
    assert r.data["subtotal"] == 10000
    assert r.data["shipping_cost"] == 250
    assert r.data["discount"] == 1000
    assert r.data["total"] == 9250
    assert r.data["coupon_code"] == "PROMO10"


def test_quote_reports_invalid_coupon_without_failing(api, variant, wilaya):
    r = api.post("/api/orders/quote/", {
        "items": [{"variant": variant.pk, "quantity": 1}], "wilaya": wilaya.pk, "coupon_code": "NOPE",
    }, format="json")
    assert r.status_code == 200
    assert r.data["discount"] == 0
    assert r.data["coupon_error"]


def test_free_shipping_threshold_applies_to_home_delivery(api, variant, wilaya):
    s = SiteSettings.load()
    s.free_shipping_threshold = 8000
    s.save()
    r = api.post("/api/orders/quote/", {
        "items": [{"variant": variant.pk, "quantity": 2}], "wilaya": wilaya.pk, "delivery_type": "home",
    }, format="json")
    assert r.data["shipping_cost"] == 0
    assert r.data["free_shipping_applied"] is True


def test_stop_desk_unavailable_is_rejected(api, variant, south_wilaya):
    r = api.post("/api/orders/quote/", {
        "items": [{"variant": variant.pk, "quantity": 1}], "wilaya": south_wilaya.pk, "delivery_type": "desk",
    }, format="json")
    assert r.status_code == 400
    assert "delivery_type" in r.data


def test_create_order_decrements_stock_and_normalises_phone(api, variant, wilaya, coupon):
    r = api.post("/api/orders/", order_payload(variant, wilaya, coupon_code="PROMO10"), format="json")
    assert r.status_code == 201, r.data
    assert r.data["number"].startswith("MP-")
    assert r.data["phone"] == "0550123456"
    assert r.data["total"] == 10000 - 1000 + 400
    assert r.data["items"][0]["size_label"] == "38"
    variant.refresh_from_db()
    coupon.refresh_from_db()
    assert variant.stock == 1
    assert coupon.used_count == 1
    assert Order.objects.get().history.count() == 1


def test_client_prices_are_ignored(api, variant, wilaya):
    payload = order_payload(variant, wilaya, total=1, subtotal=1)
    r = api.post("/api/orders/", payload, format="json")
    assert r.status_code == 201
    assert r.data["subtotal"] == 10000


def test_order_rejected_when_stock_insufficient(api, variant, wilaya):
    payload = order_payload(variant, wilaya, items=[{"variant": variant.pk, "quantity": 5}])
    r = api.post("/api/orders/", payload, format="json")
    assert r.status_code == 400
    assert "items" in r.data
    variant.refresh_from_db()
    assert variant.stock == 3


@pytest.mark.parametrize("phone", ["0450123456", "12345", "05501234567"])
def test_invalid_phone_rejected(api, variant, wilaya, phone):
    r = api.post("/api/orders/", order_payload(variant, wilaya, phone=phone), format="json")
    assert r.status_code == 400
    assert "phone" in r.data


def test_home_delivery_requires_address(api, variant, wilaya):
    r = api.post("/api/orders/", order_payload(variant, wilaya, address=""), format="json")
    assert r.status_code == 400
    r = api.post("/api/orders/", order_payload(variant, wilaya, address="", delivery_type="desk"), format="json")
    assert r.status_code == 201


def test_honeypot_blocks_bots(api, variant, wilaya):
    r = api.post("/api/orders/", order_payload(variant, wilaya, website="http://spam"), format="json")
    assert r.status_code == 400


def test_order_creation_is_throttled(api, variant, wilaya):
    variant.stock = 100
    variant.save()
    codes = [
        api.post("/api/orders/", order_payload(variant, wilaya, items=[{"variant": variant.pk, "quantity": 1}]),
                 format="json").status_code
        for _ in range(6)
    ]
    assert codes[:5] == [201] * 5
    assert codes[5] == 429


def test_cancel_restores_stock_and_reactivate_takes_it_again(api, variant, wilaya, staff):
    api.post("/api/orders/", order_payload(variant, wilaya), format="json")
    order = Order.objects.get()
    change_status(order, Order.Status.CANCELLED, by=staff)
    variant.refresh_from_db()
    assert variant.stock == 3
    change_status(order, Order.Status.CONFIRMED, by=staff)
    variant.refresh_from_db()
    assert variant.stock == 1
    assert order.history.count() == 3


def test_guest_lookup_requires_matching_phone(api, variant, wilaya):
    number = api.post("/api/orders/", order_payload(variant, wilaya), format="json").data["number"]
    assert api.get(f"/api/orders/{number}/?phone=0550123456").status_code == 200
    assert api.get(f"/api/orders/{number}/?phone=0660000000").status_code == 404


def test_coupon_limits(api, variant, wilaya, coupon):
    coupon.max_uses = 1
    coupon.save()
    assert api.post("/api/orders/", order_payload(variant, wilaya, coupon_code="PROMO10",
                                                  items=[{"variant": variant.pk, "quantity": 1}]),
                    format="json").status_code == 201
    r = api.post("/api/orders/", order_payload(variant, wilaya, coupon_code="PROMO10",
                                               items=[{"variant": variant.pk, "quantity": 1}]), format="json")
    assert r.status_code == 400
    assert "coupon_code" in r.data
