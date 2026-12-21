from rest_framework import viewsets
from accounts.permissions import IsReadOnlyOrHROrAdmin
from .models import Department
from .serializers import DepartmentSerializer


class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.select_related('head').all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsReadOnlyOrHROrAdmin]
    filterset_fields = ['is_active']
    search_fields = ['code', 'name', 'description']
    ordering_fields = ['code', 'name', 'created_at']
