from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.catalog.serializers import ProductListSerializer
from apps.catalog.views import product_queryset

from .models import WishlistItem


class WishlistAddSerializer(serializers.Serializer):
    product = serializers.IntegerField()


class WishlistView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses=ProductListSerializer(many=True))
    def get(self, request):
        ids = WishlistItem.objects.filter(user=request.user).values_list("product_id", flat=True)
        products = product_queryset().filter(pk__in=list(ids))
        return Response(ProductListSerializer(products, many=True).data)

    @extend_schema(request=WishlistAddSerializer, responses={201: None})
    def post(self, request):
        """Add one product, or merge a guest wishlist with {"products": [ids]}."""
        ids = request.data.get("products") or [request.data.get("product")]
        valid = Product.objects.active().filter(pk__in=[i for i in ids if i]).values_list("pk", flat=True)
        for pid in valid:
            WishlistItem.objects.get_or_create(user=request.user, product_id=pid)
        return Response({"products": list(valid)}, status=status.HTTP_201_CREATED)


class WishlistItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={204: None})
    def delete(self, request, product_id: int):
        item = get_object_or_404(WishlistItem, user=request.user, product_id=product_id)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
