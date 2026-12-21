from rest_framework import serializers
from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):
    head_name = serializers.SerializerMethodField()
    employee_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = [
            'id',
            'code',
            'name',
            'description',
            'head',
            'head_name',
            'employee_count',
            'is_active',
            'created_at',
            'updated_at',
        ]

    def get_head_name(self, obj):
        if obj.head:
            return obj.head.get_full_name() or obj.head.email
        return None

    def get_employee_count(self, obj):
        return obj.employees.count()
