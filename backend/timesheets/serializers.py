from rest_framework import serializers
from .models import TimesheetEntry


class TimesheetEntrySerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_id', read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)
    project_code = serializers.CharField(source='project.project_id', read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = TimesheetEntry
        fields = [
            'id',
            'employee',
            'employee_code',
            'employee_name',
            'date',
            'project',
            'project_code',
            'project_name',
            'work_category',
            'task_name',
            'work_description',
            'start_time',
            'end_time',
            'break_duration_minutes',
            'total_working_hours',
            'work_location',
            'task_status',
            'remarks',
            'attachment',
            'submission_status',
            'is_locked',
            'manager_comment',
            'reviewed_by',
            'reviewed_by_name',
            'reviewed_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'total_working_hours',
            'is_locked',
            'reviewed_by',
            'reviewed_at',
            'created_at',
            'updated_at',
        ]

    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by:
            return obj.reviewed_by.get_full_name() or obj.reviewed_by.email
        return None

    def validate(self, attrs):
        start = attrs.get('start_time', getattr(self.instance, 'start_time', None))
        end = attrs.get('end_time', getattr(self.instance, 'end_time', None))
        brk = attrs.get('break_duration_minutes', getattr(self.instance, 'break_duration_minutes', 0))
        if start and end and end <= start:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})
        if start and end:
            mins = (end.hour * 60 + end.minute) - (start.hour * 60 + start.minute) - brk
            if mins < 0:
                raise serializers.ValidationError({'break_duration_minutes': 'Break duration exceeds working window.'})
        return attrs
