from decimal import Decimal
from django.db import transaction
from rest_framework import serializers
from .models import (
    EvaluationKPIScore,
    IncentivePolicy,
    KPI,
    KPIPolicy,
    PayoutRecord,
    PerformanceEvaluation,
    PerformanceTarget,
    VariableCalculation,
)


class PerformanceTargetSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)
    project_code = serializers.CharField(source='project.project_id', read_only=True)

    class Meta:
        model = PerformanceTarget
        fields = [
            'id',
            'project',
            'project_code',
            'project_name',
            'employee',
            'employee_name',
            'target_name',
            'description',
            'expected_outcome',
            'measurement_criteria',
            'target_value',
            'actual_achievement',
            'weightage',
            'deadline',
            'supporting_evidence',
            'completion_status',
            'created_at',
            'updated_at',
        ]


class KPISerializer(serializers.ModelSerializer):
    class Meta:
        model = KPI
        fields = ['id', 'policy', 'name', 'description', 'weightage', 'is_active', 'created_at']


class KPIPolicySerializer(serializers.ModelSerializer):
    kpis = KPISerializer(many=True, read_only=True)
    total_active_weightage = serializers.SerializerMethodField()

    class Meta:
        model = KPIPolicy
        fields = [
            'id',
            'name',
            'description',
            'is_active',
            'effective_from',
            'effective_to',
            'total_active_weightage',
            'kpis',
            'created_at',
        ]

    def get_total_active_weightage(self, obj):
        return sum(k.weightage for k in obj.kpis.filter(is_active=True))


class IncentivePolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = IncentivePolicy
        fields = '__all__'


class EvaluationKPIScoreSerializer(serializers.ModelSerializer):
    kpi_name = serializers.CharField(source='kpi.name', read_only=True)
    kpi_weightage = serializers.DecimalField(source='kpi.weightage', max_digits=5, decimal_places=2, read_only=True)

    class Meta:
        model = EvaluationKPIScore
        fields = ['id', 'kpi', 'kpi_name', 'kpi_weightage', 'score', 'weighted_score', 'comments']
        read_only_fields = ['weighted_score']


class PerformanceEvaluationSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_id', read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)
    project_code = serializers.CharField(source='project.project_id', read_only=True)
    evaluator_name = serializers.SerializerMethodField()
    kpi_scores = EvaluationKPIScoreSerializer(many=True, required=False)

    class Meta:
        model = PerformanceEvaluation
        fields = [
            'id',
            'employee',
            'employee_code',
            'employee_name',
            'project',
            'project_code',
            'project_name',
            'evaluator',
            'evaluator_name',
            'kpi_policy',
            'evaluation_period',
            'overall_score',
            'manager_feedback',
            'employee_achievements',
            'improvement_areas',
            'supporting_document',
            'status',
            'kpi_scores',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['overall_score', 'evaluator', 'created_at', 'updated_at']

    def get_evaluator_name(self, obj):
        if obj.evaluator:
            return obj.evaluator.get_full_name() or obj.evaluator.email
        return None

    def create(self, validated_data):
        scores_data = validated_data.pop('kpi_scores', [])
        with transaction.atomic():
            evaluation = PerformanceEvaluation.objects.create(**validated_data)
            total = Decimal('0.00')
            for s in scores_data:
                item = EvaluationKPIScore.objects.create(evaluation=evaluation, **s)
                total += item.weighted_score
            evaluation.overall_score = total
            evaluation.save(update_fields=['overall_score'])
        return evaluation

    def update(self, instance, validated_data):
        scores_data = validated_data.pop('kpi_scores', None)
        with transaction.atomic():
            for attr, val in validated_data.items():
                setattr(instance, attr, val)
            if scores_data is not None:
                instance.kpi_scores.all().delete()
                total = Decimal('0.00')
                for s in scores_data:
                    item = EvaluationKPIScore.objects.create(evaluation=instance, **s)
                    total += item.weighted_score
                instance.overall_score = total
            instance.save()
        return instance


class VariableCalculationSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='evaluation.employee.full_name', read_only=True)
    project_name = serializers.CharField(source='evaluation.project.name', read_only=True)
    evaluation_period = serializers.CharField(source='evaluation.evaluation_period', read_only=True)
    policy_name = serializers.CharField(source='incentive_policy.name', read_only=True)

    class Meta:
        model = VariableCalculation
        fields = [
            'id',
            'evaluation',
            'employee_name',
            'project_name',
            'evaluation_period',
            'incentive_policy',
            'policy_name',
            'performance_score',
            'max_eligible_amount',
            'payout_percentage',
            'calculated_incentive',
            'calculation_mode',
            'policy_version',
            'formula_snapshot',
            'created_at',
        ]


class PayoutRecordSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_id', read_only=True)
    project_name = serializers.CharField(source='project.name', read_only=True)
    approved_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PayoutRecord
        fields = [
            'id',
            'calculation',
            'employee',
            'employee_code',
            'employee_name',
            'project',
            'project_name',
            'approved_amount',
            'status',
            'approved_by',
            'approved_by_name',
            'approved_at',
            'remarks',
        ]

    def get_approved_by_name(self, obj):
        if obj.approved_by:
            return obj.approved_by.get_full_name() or obj.approved_by.email
        return None
