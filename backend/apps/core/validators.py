import re

from rest_framework import serializers

ALGERIAN_MOBILE_RE = re.compile(r"^0[5-7]\d{8}$")


def normalize_phone(value: str) -> str:
    """Accept '0550 12 34 56', '+213550123456', '213550123456' and return '0550123456'."""
    digits = re.sub(r"\D", "", value or "")
    if digits.startswith("213") and len(digits) == 12:
        digits = "0" + digits[3:]
    return digits


def validate_algerian_phone(value: str) -> str:
    phone = normalize_phone(value)
    if not ALGERIAN_MOBILE_RE.match(phone):
        raise serializers.ValidationError(
            "Numéro de téléphone invalide (format attendu : 05XXXXXXXX, 06XXXXXXXX ou 07XXXXXXXX)."
        )
    return phone


class HoneypotMixin(serializers.Serializer):
    """Hidden 'website' field: bots fill it, humans don't."""

    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate_website(self, value: str) -> str:
        if value:
            raise serializers.ValidationError("Spam détecté.")
        return value
