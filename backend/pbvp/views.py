from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsHROrAdmin, IsManagerOrAbove, IsReadOnlyOrHROrAdmin
from .models import (
    IncentivePolicy,
    KPI,
    KPIPolicy,
    PayoutRecord,
    PerformanceEvaluation,
    PerformanceTarget,
    VariableCalculation,
)
from .serializers import (
    IncentivePolicySerializer,
    KPIPolicySerializer,
    KPISerializer,
    PayoutRecordSerializer,
    PerformanceEvaluationSerializer,
    PerformanceTargetSerializer,
    VariableCalculationSerializer,
)
from .services import calculate_variable_incentive


class PerformanceTargetViewSet(viewsets.ModelViewSet):
    queryset = PerformanceTarget.objects.select_related('project', 'employee').all()
    serializer_class = PerformanceTargetSerializer
    filterset_fields = ['project', 'employee', 'completion_status']
    search_fields = ['target_name', 'description', 'employee__full_name', 'project__name']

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
            return qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user) | Q(project__project_manager__user=user)).distinct()
        return qs.filter(employee__user=user)


class KPIPolicyViewSet(viewsets.ModelViewSet):
    queryset = KPIPolicy.objects.prefetch_related('kpis').all()
    serializer_class = KPIPolicySerializer
    permission_classes = [IsReadOnlyOrHROrAdmin]

    @action(detail=True, methods=['post'], permission_classes=[IsHROrAdmin])
    def validate_weights(self, request, pk=None):
        policy = self.get_object()
        total = sum(k.weightage for k in policy.kpis.filter(is_active=True))
        is_valid = float(total) == 100.0
        return Response({'total_weightage': total, 'is_valid': is_valid})


class KPIViewSet(viewsets.ModelViewSet):
    queryset = KPI.objects.select_related('policy').all()
    serializer_class = KPISerializer
    permission_classes = [IsReadOnlyOrHROrAdmin]
    filterset_fields = ['policy', 'is_active']


class IncentivePolicyViewSet(viewsets.ModelViewSet):
    queryset = IncentivePolicy.objects.all()
    serializer_class = IncentivePolicySerializer
    permission_classes = [IsReadOnlyOrHROrAdmin]
    filterset_fields = ['is_active', 'calculation_mode', 'is_demo_policy']


class PerformanceEvaluationViewSet(viewsets.ModelViewSet):
    queryset = PerformanceEvaluation.objects.select_related('employee', 'project', 'evaluator', 'kpi_policy').prefetch_related('kpi_scores__kpi').all()
    serializer_class = PerformanceEvaluationSerializer
    filterset_fields = ['employee', 'project', 'status', 'evaluation_period']
    search_fields = ['employee__full_name', 'project__name', 'evaluation_period']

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
            return qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user) | Q(evaluator=user)).distinct()
        return qs.filter(employee__user=user)

    def perform_create(self, serializer):
        serializer.save(evaluator=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[IsManagerOrAbove], url_path='calculate-incentive')
    def calculate_incentive(self, request, pk=None):
        evaluation = self.get_object()
        policy_id = request.data.get('incentive_policy')
        if policy_id:
            policy = IncentivePolicy.objects.get(pk=policy_id)
        else:
            policy = IncentivePolicy.objects.filter(is_active=True).first()
        if not policy:
            return Response({'detail': 'No active incentive policy found.'}, status=status.HTTP_400_BAD_REQUEST)
        calc = calculate_variable_incentive(evaluation, policy)
        return Response(VariableCalculationSerializer(calc).data, status=status.HTTP_200_OK)


class VariableCalculationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = VariableCalculation.objects.select_related('evaluation__employee', 'evaluation__project', 'incentive_policy').all()
    serializer_class = VariableCalculationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.is_super_admin or user.is_hr:
            return qs
        if user.is_manager:
            return qs.filter(Q(evaluation__employee__user=user) | Q(evaluation__employee__reporting_manager__user=user)).distinct()
        return qs.filter(evaluation__employee__user=user)


class PayoutRecordViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PayoutRecord.objects.select_related('employee', 'project', 'approved_by', 'calculation').all()
    serializer_class = PayoutRecordSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['employee', 'project', 'status']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.is_super_admin or user.is_hr:
            return qs
        if user.is_manager:
            return qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user)).distinct()
        return qs.filter(employee__user=user)
