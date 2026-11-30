import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Category, Color, Product, ProductVariant, Size
from apps.promotions.models import Coupon
from apps.shipping.models import Wilaya


@pytest.fixture(autouse=True)
def _clear_cache():
    cache.clear()  # throttling state
    yield
    cache.clear()


@pytest.fixture
def api():
    return APIClient()


@pytest.fixture
def wilaya(db):
    return Wilaya.objects.create(code=31, name_fr="Oran", name_ar="وهران", home_price=400, desk_price=250)


@pytest.fixture
def south_wilaya(db):
    return Wilaya.objects.create(code=54, name_fr="In Guezzam", home_price=1200, desk_price=None)


@pytest.fixture
def product(db):
    cat = Category.objects.create(name_fr="Boots", slug="boots")
    return Product.objects.create(name_fr="Bottine Test", category=cat, price=5000, reference="BT-1")


@pytest.fixture
def variant(product):
    color = Color.objects.create(name_fr="Noir", hex="#000000")
    size = Size.objects.create(label="38")
    return ProductVariant.objects.create(product=product, color=color, size=size, sku="BT-1-NOI-38", stock=3)


@pytest.fixture
def coupon(db):
    return Coupon.objects.create(code="PROMO10", discount_type=Coupon.PERCENT, value=10)


@pytest.fixture
def user(db):
    return User.objects.create_user(email="client@example.com", password="Sup3r-secret-pw")


@pytest.fixture
def staff(db):
    return User.objects.create_user(email="staff@example.com", password="Sup3r-secret-pw", is_staff=True)


def order_payload(variant, wilaya, **overrides):
    data = {
        "items": [{"variant": variant.pk, "quantity": 2}],
        "full_name": "Amina Benali",
        "phone": "0550 12 34 56",
        "wilaya": wilaya.pk,
        "commune": "Oran",
        "address": "12 rue des Fleurs",
        "delivery_type": "home",
    }
    data.update(overrides)
    return data
