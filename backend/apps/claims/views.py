from rest_framework import generics
from rest_framework.throttling import ScopedRateThrottle

from .serializers import ClaimCreateSerializer


class ClaimCreateView(generics.CreateAPIView):
    serializer_class = ClaimCreateSerializer
    throttle_scope = "forms"
    throttle_classes = [ScopedRateThrottle]
