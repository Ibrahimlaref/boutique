from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.orders.models import Order, OrderItem

from .models import Review
from .serializers import ReviewSerializer, ReviewSummarySerializer


class ProductReviewsView(generics.ListCreateAPIView):
    """GET approved reviews of a product; POST a review (logged-in customers, moderated)."""

    serializer_class = ReviewSerializer
    filter_backends: list = []

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_product(self) -> Product:
        return get_object_or_404(Product.objects.active(), slug=self.kwargs["slug"])

    def get_queryset(self):
        return Review.objects.filter(product__slug=self.kwargs["slug"], is_approved=True)

    def perform_create(self, serializer):
        product = self.get_product()
        user = self.request.user
        if Review.objects.filter(product=product, user=user).exists():
            raise serializers.ValidationError({"detail": "Vous avez déjà donné votre avis sur ce produit."})
        verified = OrderItem.objects.filter(
            product=product, order__user=user, order__status=Order.Status.DELIVERED
        ).exists()
        name = user.get_full_name() or user.email.split("@")[0]
        serializer.save(product=product, user=user, author_name=name, is_verified=verified, is_approved=False)

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)
        response.data = {"detail": "Merci ! Votre avis sera publié après validation.", **response.data}
        return response


class ProductReviewSummaryView(APIView):
    @extend_schema(responses=ReviewSummarySerializer)
    def get(self, request, slug: str):
        qs = Review.objects.filter(product__slug=slug, is_approved=True)
        agg = qs.aggregate(average=Avg("rating"), count=Count("id"))
        dist = {str(i): 0 for i in range(1, 6)}
        for row in qs.values("rating").annotate(n=Count("id")):
            dist[str(row["rating"])] = row["n"]
        return Response({**agg, "distribution": dist}, status=status.HTTP_200_OK)
