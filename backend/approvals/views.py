from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsHROrAdmin, IsManagerOrAbove
from audit_logs.utils import log_audit
from notifications.models import Notification
from pbvp.models import PayoutRecord, PerformanceEvaluation
from .models import PBVPApprovalAction, PBVPApprovalRequest
from .serializers import PBVPApprovalRequestSerializer


class PBVPApprovalRequestViewSet(viewsets.ModelViewSet):
    queryset = PBVPApprovalRequest.objects.select_related(
        'evaluation__employee',
        'evaluation__project',
        'submitted_by',
    ).prefetch_related('history__actor').all()
    serializer_class = PBVPApprovalRequestSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['current_stage']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.is_super_admin or user.is_hr:
            return qs
        if user.is_manager:
            return qs.filter(evaluation__employee__reporting_manager__user=user) | qs.filter(evaluation__evaluator=user)
        return qs.filter(evaluation__employee__user=user)

    @action(detail=True, methods=['post'], permission_classes=[IsManagerOrAbove])
    def transition(self, request, pk=None):
        action_type = request.data.get('action')
        comments = request.data.get('comments', '')

        stage_map = {
            'SUBMIT': (PBVPApprovalRequest.Stage.MANAGER_EVALUATION, PerformanceEvaluation.Status.MANAGER_EVALUATION),
            'MANAGER_APPROVE': (PBVPApprovalRequest.Stage.HR_REVIEW, PerformanceEvaluation.Status.HR_REVIEW),
            'HR_APPROVE': (PBVPApprovalRequest.Stage.APPROVED, PerformanceEvaluation.Status.APPROVED),
            'FINAL_APPROVE': (PBVPApprovalRequest.Stage.APPROVED, PerformanceEvaluation.Status.APPROVED),
            'REJECT': (PBVPApprovalRequest.Stage.REJECTED, PerformanceEvaluation.Status.REJECTED),
            'REQUEST_REVISION': (PBVPApprovalRequest.Stage.REVISION_REQUESTED, PerformanceEvaluation.Status.REVISION_REQUESTED),
        }

        if action_type not in stage_map:
            return Response({'detail': 'Invalid approval action.'}, status=status.HTTP_400_BAD_REQUEST)

        if action_type in ('HR_APPROVE', 'FINAL_APPROVE') and not (request.user.is_hr or request.user.is_super_admin):
            return Response({'detail': 'Only HR or Super Admin can perform HR/Final approval.'}, status=status.HTTP_403_FORBIDDEN)

        to_stage, eval_status = stage_map[action_type]

        with transaction.atomic():
            req = self.get_object()
            from_stage = req.current_stage
            req.current_stage = to_stage
            req.save(update_fields=['current_stage', 'updated_at'])

            req.evaluation.status = eval_status
            req.evaluation.save(update_fields=['status', 'updated_at'])

            PBVPApprovalAction.objects.create(
                approval_request=req,
                actor=request.user,
                action=action_type,
                from_stage=from_stage,
                to_stage=to_stage,
                comments=comments,
            )

            if to_stage == PBVPApprovalRequest.Stage.APPROVED:
                calc = getattr(req.evaluation, 'variable_calculation', None)
                if calc:
                    PayoutRecord.objects.update_or_create(
                        calculation=calc,
                        defaults={
                            'employee': req.evaluation.employee,
                            'project': req.evaluation.project,
                            'approved_amount': calc.calculated_incentive,
                            'status': PayoutRecord.Status.APPROVED_PENDING_PAYOUT,
                            'approved_by': request.user,
                            'remarks': comments,
                        },
                    )

            if req.evaluation.employee.user:
                Notification.objects.create(
                    recipient=req.evaluation.employee.user,
                    title=f'PBVP Evaluation {to_stage.replace("_", " ").title()}',
                    message=f'Your PBVP evaluation for {req.evaluation.project.name} moved to {to_stage}.',
                    category=Notification.Category.PBVP,
                )

            log_audit(
                request.user,
                f'PBVP_{action_type}',
                'PBVPApprovalRequest',
                req.id,
                {'from': from_stage, 'to': to_stage, 'comments': comments},
            )

        return Response(self.get_serializer(req).data)
