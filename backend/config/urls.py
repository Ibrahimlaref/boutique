import os

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from apps.accounts import views as accounts
from apps.catalog import views as catalog
from apps.claims.views import ClaimCreateView
from apps.core import views as core
from apps.dashboard import views as dash
from apps.orders import views as orders
from apps.reviews import views as reviews
from apps.shipping.views import WilayaViewSet
from apps.wishlist import views as wishlist

router = DefaultRouter()
router.register("categories", catalog.CategoryViewSet, basename="category")
router.register("products", catalog.ProductViewSet, basename="product")
router.register("colors", catalog.ColorViewSet, basename="color")
router.register("sizes", catalog.SizeViewSet, basename="size")
router.register("wilayas", WilayaViewSet, basename="wilaya")
router.register("account/addresses", accounts.AddressViewSet, basename="address")

dash_router = DefaultRouter()
dash_router.register("orders", dash.OrderAdminViewSet, basename="dash-order")
dash_router.register("products", dash.ProductAdminViewSet, basename="dash-product")
dash_router.register("product-images", dash.ProductImageAdminViewSet, basename="dash-product-image")
dash_router.register("categories", dash.CategoryAdminViewSet, basename="dash-category")
dash_router.register("colors", dash.ColorAdminViewSet, basename="dash-color")
dash_router.register("sizes", dash.SizeAdminViewSet, basename="dash-size")
dash_router.register("wilayas", dash.WilayaAdminViewSet, basename="dash-wilaya")
dash_router.register("coupons", dash.CouponAdminViewSet, basename="dash-coupon")
dash_router.register("reviews", dash.ReviewAdminViewSet, basename="dash-review")
dash_router.register("claims", dash.ClaimAdminViewSet, basename="dash-claim")
dash_router.register("messages", dash.MessageAdminViewSet, basename="dash-message")
dash_router.register("slides", dash.SlideAdminViewSet, basename="dash-slide")
dash_router.register("faqs", dash.FAQAdminViewSet, basename="dash-faq")
dash_router.register("stores", dash.StoreAdminViewSet, basename="dash-store")
dash_router.register("testimonials", dash.TestimonialAdminViewSet, basename="dash-testimonial")
dash_router.register("customers", dash.CustomerAdminViewSet, basename="dash-customer")

api = [
    path("", include(router.urls)),
    path("health/", core.HealthView.as_view(), name="health"),
    path("content/site/", core.SiteContentView.as_view(), name="site-content"),
    path("content/contact/", core.ContactMessageCreateView.as_view(), name="contact"),
    path("search/suggest/", catalog.SearchSuggestView.as_view(), name="search-suggest"),
    path("products/<slug:slug>/reviews/", reviews.ProductReviewsView.as_view(), name="product-reviews"),
    path("products/<slug:slug>/reviews/summary/", reviews.ProductReviewSummaryView.as_view(), name="review-summary"),
    path("orders/quote/", orders.QuoteView.as_view(), name="order-quote"),
    path("orders/", orders.OrderCreateView.as_view(), name="order-create"),
    path("orders/<str:number>/", orders.OrderLookupView.as_view(), name="order-lookup"),
    path("claims/", ClaimCreateView.as_view(), name="claim-create"),
    path("auth/register/", accounts.RegisterView.as_view(), name="register"),
    path("auth/login/", accounts.LoginView.as_view(), name="login"),
    path("auth/refresh/", accounts.RefreshView.as_view(), name="refresh"),
    path("auth/logout/", accounts.LogoutView.as_view(), name="logout"),
    path("auth/me/", accounts.MeView.as_view(), name="me"),
    path("auth/password/", accounts.ChangePasswordView.as_view(), name="change-password"),
    path("account/orders/", orders.MyOrdersView.as_view(), name="my-orders"),
    path("wishlist/", wishlist.WishlistView.as_view(), name="wishlist"),
    path("wishlist/<int:product_id>/", wishlist.WishlistItemView.as_view(), name="wishlist-item"),
    path("dashboard/stats/", dash.StatsView.as_view(), name="dash-stats"),
    path("dashboard/settings/", dash.SettingsAdminView.as_view(), name="dash-settings"),
    path("dashboard/", include(dash_router.urls)),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path("docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include(api)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif os.getenv("SERVE_MEDIA") == "true" and not os.getenv("R2_BUCKET"):
    # fallback for quick demos without object storage (files vanish when the host's disk is reset)
    urlpatterns += [re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
