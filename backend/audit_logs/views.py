from rest_framework import viewsets
from accounts.permissions import IsHROrAdmin
from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related('actor').all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsHROrAdmin]
    filterset_fields = ['action', 'entity_type']
    search_fields = ['action', 'entity_type', 'entity_id', 'actor__email']
