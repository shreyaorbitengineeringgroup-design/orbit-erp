from rest_framework import serializers
from .models import PBVPApprovalAction, PBVPApprovalRequest


class PBVPApprovalActionSerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = PBVPApprovalAction
        fields = ['id', 'actor', 'actor_name', 'action', 'from_stage', 'to_stage', 'comments', 'created_at']

    def get_actor_name(self, obj):
        if obj.actor:
            return obj.actor.get_full_name() or obj.actor.email
        return 'System'


class PBVPApprovalRequestSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='evaluation.employee.full_name', read_only=True)
    project_name = serializers.CharField(source='evaluation.project.name', read_only=True)
    evaluation_period = serializers.CharField(source='evaluation.evaluation_period', read_only=True)
    overall_score = serializers.DecimalField(source='evaluation.overall_score', max_digits=6, decimal_places=2, read_only=True)
    calculated_incentive = serializers.SerializerMethodField()
    history = PBVPApprovalActionSerializer(many=True, read_only=True)

    class Meta:
        model = PBVPApprovalRequest
        fields = [
            'id',
            'evaluation',
            'employee_name',
            'project_name',
            'evaluation_period',
            'overall_score',
            'calculated_incentive',
            'current_stage',
            'submitted_by',
            'history',
            'created_at',
            'updated_at',
        ]

    def get_calculated_incentive(self, obj):
        calc = getattr(obj.evaluation, 'variable_calculation', None)
        return str(calc.calculated_incentive) if calc else '0.00'
