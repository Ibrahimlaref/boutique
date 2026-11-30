from django.db import models
from rest_framework import serializers


class RelativeImageField(serializers.ImageField):
    """Return '/media/...' instead of an absolute URL so the SPA works behind any host or proxy."""

    def to_representation(self, value):
        if not value:
            return None
        try:
            return value.url
        except ValueError:
            return None


class BaseModelSerializer(serializers.ModelSerializer):
    serializer_field_mapping = {
        **serializers.ModelSerializer.serializer_field_mapping,
        models.ImageField: RelativeImageField,
    }
