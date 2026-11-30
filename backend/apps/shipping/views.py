from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Wilaya
from .serializers import CommuneSerializer, WilayaSerializer


class WilayaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Wilaya.objects.filter(is_active=True)
    serializer_class = WilayaSerializer
    pagination_class = None
    filter_backends: list = []

    @action(detail=True, serializer_class=CommuneSerializer)
    def communes(self, request, pk=None):
        wilaya = self.get_object()
        return Response(CommuneSerializer(wilaya.communes.all(), many=True).data)
