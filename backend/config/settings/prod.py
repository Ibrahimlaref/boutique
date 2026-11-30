from .base import *  # noqa: F401,F403
from .base import SECRET_KEY, STORAGES

if SECRET_KEY.startswith("dev-"):
    raise RuntimeError("Set DJANGO_SECRET_KEY in production.")

DEBUG = False
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
REFRESH_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 60 * 60 * 24 * 30
SECURE_CONTENT_TYPE_NOSNIFF = True
# health checks from the platform arrive over plain HTTP
SECURE_REDIRECT_EXEMPT = [r"^api/health/$"]
SESSION_COOKIE_SAMESITE = "Lax"

# compressed, cache-busted static files served by WhiteNoise
STORAGES = {
    **STORAGES,
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
    "loggers": {"django.request": {"handlers": ["console"], "level": "WARNING", "propagate": False}},
}
