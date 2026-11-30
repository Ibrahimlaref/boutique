import pytest

from apps.reviews.models import Review

from .conftest import order_payload

pytestmark = pytest.mark.django_db


def test_product_list_filters_and_detail(api, variant, product):
    r = api.get("/api/products/?category=boots&size=38")
    assert r.status_code == 200
    assert r.data["count"] == 1
    item = r.data["results"][0]
    assert item["sizes"] == ["38"] and item["in_stock"] is True
    assert api.get("/api/products/?size=41").data["count"] == 0

    d = api.get(f"/api/products/{product.slug}/").data
    assert d["variants"][0]["sku"] == "BT-1-NOI-38"
    assert d["size_options"] == [{"id": variant.size_id, "label": "38"}]


def test_product_translation_follows_accept_language(api, product):
    product.name_ar = "حذاء تجريبي"
    product.save()
    assert api.get(f"/api/products/{product.slug}/", HTTP_ACCEPT_LANGUAGE="ar").data["name"] == "حذاء تجريبي"
    assert api.get(f"/api/products/{product.slug}/", HTTP_ACCEPT_LANGUAGE="fr").data["name"] == "Bottine Test"


def test_auth_flow_with_refresh_cookie(api):
    r = api.post("/api/auth/register/", {"email": "New@Example.com", "password": "Very-strong-pw-1"}, format="json")
    assert r.status_code == 201
    assert r.data["user"]["email"] == "new@example.com"
    assert "mp_refresh" in r.cookies
    r = api.post("/api/auth/refresh/")
    assert r.status_code == 200 and r.data["access"]
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")
    assert api.get("/api/auth/me/").data["email"] == "new@example.com"
    api.post("/api/auth/logout/")
    api.cookies.clear()
    assert api.post("/api/auth/refresh/").status_code == 401


def test_logged_in_order_appears_in_account(api, user, variant, wilaya):
    api.force_authenticate(user)
    api.post("/api/orders/", order_payload(variant, wilaya), format="json")
    r = api.get("/api/account/orders/")
    assert r.data["count"] == 1


def test_reviews_are_moderated_and_one_per_user(api, user, product):
    assert api.post(f"/api/products/{product.slug}/reviews/", {"rating": 5, "comment": "Top"}).status_code == 401
    api.force_authenticate(user)
    r = api.post(f"/api/products/{product.slug}/reviews/", {"rating": 5, "comment": "Top"}, format="json")
    assert r.status_code == 201
    assert api.get(f"/api/products/{product.slug}/reviews/").data["count"] == 0  # not approved yet
    Review.objects.update(is_approved=True)
    assert api.get(f"/api/products/{product.slug}/reviews/summary/").data["average"] == 5
    r = api.post(f"/api/products/{product.slug}/reviews/", {"rating": 1, "comment": "Again"}, format="json")
    assert r.status_code == 400


def test_wishlist(api, user, product):
    api.force_authenticate(user)
    assert api.post("/api/wishlist/", {"products": [product.pk]}, format="json").status_code == 201
    assert [p["id"] for p in api.get("/api/wishlist/").data] == [product.pk]
    assert api.delete(f"/api/wishlist/{product.pk}/").status_code == 204
    assert api.get("/api/wishlist/").data == []


def test_claim_and_contact_forms(api):
    r = api.post("/api/claims/", {"claim_type": "exchange", "full_name": "Sara", "phone": "0770112233",
                                  "message": "Pointure trop petite", "order_number": "MP-000001"}, format="json")
    assert r.status_code == 201
    r = api.post("/api/content/contact/", {"name": "Sara", "message": "Bonjour"}, format="json")
    assert r.status_code == 201


def test_dashboard_requires_staff(api, user, staff, variant, wilaya):
    assert api.get("/api/dashboard/stats/").status_code == 401
    api.force_authenticate(user)
    assert api.get("/api/dashboard/stats/").status_code == 403
    api.force_authenticate(staff)
    api.post("/api/orders/", order_payload(variant, wilaya), format="json")
    stats = api.get("/api/dashboard/stats/").data
    assert stats["pending_orders"] == 1 and len(stats["daily"]) == 14

    order_id = api.get("/api/dashboard/orders/").data["results"][0]["id"]
    r = api.post(f"/api/dashboard/orders/{order_id}/status/", {"status": "confirmed", "note": "Appel OK"}, format="json")
    assert r.status_code == 200 and r.data["status"] == "confirmed"
    assert r.data["history"][-1]["changed_by"] == "staff@example.com"


def test_dashboard_product_upsert_variants(api, staff, product, variant):
    api.force_authenticate(staff)
    r = api.patch(f"/api/dashboard/products/{product.pk}/", {
        "price": 5500,
        "variants": [
            {"id": variant.pk, "color": variant.color_id, "size": variant.size_id, "stock": 9},
            {"color": variant.color_id, "size": None, "stock": 1},
        ],
    }, format="json")
    assert r.status_code == 200, r.data
    variant.refresh_from_db()
    assert variant.stock == 9
    assert product.variants.count() == 2
    assert api.get(f"/api/products/{product.slug}/").data["price"] == 5500
