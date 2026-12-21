from rest_framework import serializers
from .models import Project, ProjectAssignment


class ProjectAssignmentSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_id', read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)
    project_code = serializers.CharField(source='project.project_id', read_only=True)

    class Meta:
        model = ProjectAssignment
        fields = [
            'id',
            'project',
            'project_code',
            'project_name',
            'employee',
            'employee_code',
            'employee_name',
            'role_in_project',
            'assigned_at',
            'is_active',
        ]


class ProjectSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    project_manager_name = serializers.CharField(source='project_manager.full_name', read_only=True)
    assigned_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id',
            'project_id',
            'name',
            'description',
            'department',
            'department_name',
            'project_manager',
            'project_manager_name',
            'start_date',
            'end_date',
            'priority',
            'status',
            'expected_deliverables',
            'budget',
            'max_variable_incentive',
            'review_period',
            'assigned_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_assigned_count(self, obj):
        return obj.assignments.filter(is_active=True).count()
