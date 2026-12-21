from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    IncentivePolicyViewSet,
    KPIPolicyViewSet,
    KPIViewSet,
    PayoutRecordViewSet,
    PerformanceEvaluationViewSet,
    PerformanceTargetViewSet,
    VariableCalculationViewSet,
)

router = DefaultRouter()
router.register('targets', PerformanceTargetViewSet, basename='pbvp-target')
router.register('kpi-policies', KPIPolicyViewSet, basename='pbvp-kpi-policy')
router.register('kpis', KPIViewSet, basename='pbvp-kpi')
router.register('incentive-policies', IncentivePolicyViewSet, basename='pbvp-incentive-policy')
router.register('evaluations', PerformanceEvaluationViewSet, basename='pbvp-evaluation')
router.register('calculations', VariableCalculationViewSet, basename='pbvp-calculation')
router.register('payouts', PayoutRecordViewSet, basename='pbvp-payout')

urlpatterns = [
    path('', include(router.urls)),
]
