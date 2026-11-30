from rest_framework import serializers

from apps.core.validators import HoneypotMixin, validate_algerian_phone

from .models import Claim


class ClaimCreateSerializer(HoneypotMixin, serializers.ModelSerializer):
    class Meta:
        model = Claim
        fields = ["claim_type", "order_number", "full_name", "phone", "message", "website"]

    def validate_phone(self, value: str) -> str:
        return validate_algerian_phone(value)

    def create(self, validated_data):
        validated_data.pop("website", None)
        return super().create(validated_data)


class ClaimSerializer(serializers.ModelSerializer):
    class Meta:
        model = Claim
        fields = ["id", "claim_type", "order_number", "full_name", "phone", "message", "status", "admin_note", "created_at"]
        read_only_fields = ["id", "claim_type", "order_number", "full_name", "phone", "message", "created_at"]
