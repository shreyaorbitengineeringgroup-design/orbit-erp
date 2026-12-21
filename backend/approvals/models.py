from django.conf import settings
from django.db import models
from pbvp.models import PerformanceEvaluation


class PBVPApprovalRequest(models.Model):
    class Stage(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        MANAGER_EVALUATION = 'MANAGER_EVALUATION', 'Manager Evaluation'
        HR_REVIEW = 'HR_REVIEW', 'HR Review'
        FINAL_APPROVAL = 'FINAL_APPROVAL', 'Final Approval'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        REVISION_REQUESTED = 'REVISION_REQUESTED', 'Revision Requested'

    evaluation = models.OneToOneField(
        PerformanceEvaluation,
        on_delete=models.CASCADE,
        related_name='approval_request',
    )
    current_stage = models.CharField(max_length=25, choices=Stage.choices, default=Stage.DRAFT, db_index=True)
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='submitted_pbvp_approvals',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"Approval #{self.id} - {self.evaluation} ({self.current_stage})"


class PBVPApprovalAction(models.Model):
    approval_request = models.ForeignKey(
        PBVPApprovalRequest,
        on_delete=models.CASCADE,
        related_name='history',
    )
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=40)
    from_stage = models.CharField(max_length=25)
    to_stage = models.CharField(max_length=25)
    comments = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
