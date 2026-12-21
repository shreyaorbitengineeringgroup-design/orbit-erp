from django.db.models import Q
from rest_framework import viewsets
from accounts.permissions import IsManagerOrAbove
from rest_framework.permissions import IsAuthenticated
from .models import Project, ProjectAssignment
from .serializers import ProjectAssignmentSerializer, ProjectSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.select_related('department', 'project_manager').all()
    serializer_class = ProjectSerializer
    filterset_fields = ['department', 'status', 'priority', 'review_period']
    search_fields = ['project_id', 'name', 'description']
    ordering_fields = ['project_id', 'name', 'start_date', 'end_date', 'priority', 'status']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsManagerOrAbove()]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.is_super_admin or user.is_hr:
            return qs
        if user.is_manager:
            return qs.filter(
                Q(project_manager__user=user) | Q(assignments__employee__user=user)
            ).distinct()
        return qs.filter(assignments__employee__user=user).distinct()


class ProjectAssignmentViewSet(viewsets.ModelViewSet):
    queryset = ProjectAssignment.objects.select_related('project', 'employee').all()
    serializer_class = ProjectAssignmentSerializer
    filterset_fields = ['project', 'employee', 'is_active']
    search_fields = ['project__name', 'project__project_id', 'employee__full_name', 'role_in_project']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsManagerOrAbove()]
