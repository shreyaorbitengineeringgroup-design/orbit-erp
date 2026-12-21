from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from employees.models import Employee
from projects.models import Project


class PerformanceTarget(models.Model):
    class CompletionStatus(models.TextChoices):
        NOT_STARTED = 'NOT_STARTED', 'Not Started'
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        ACHIEVED = 'ACHIEVED', 'Achieved'
        MISSED = 'MISSED', 'Missed'

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='performance_targets')
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='performance_targets')
    target_name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    expected_outcome = models.TextField(blank=True)
    measurement_criteria = models.TextField(blank=True)
    target_value = models.DecimalField(max_digits=10, decimal_places=2, default=100)
    actual_achievement = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    weightage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    deadline = models.DateField()
    supporting_evidence = models.FileField(upload_to='pbvp/target_evidence/', null=True, blank=True)
    completion_status = models.CharField(
        max_length=20,
        choices=CompletionStatus.choices,
        default=CompletionStatus.NOT_STARTED,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['deadline', '-created_at']

    def __str__(self):
        return f"{self.target_name} ({self.employee.full_name})"


class KPIPolicy(models.Model):
    name = models.CharField(max_length=150, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-effective_from']

    def __str__(self):
        return self.name


class KPI(models.Model):
    policy = models.ForeignKey(KPIPolicy, on_delete=models.CASCADE, related_name='kpis')
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    weightage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('policy', 'name')
        ordering = ['-weightage', 'name']

    def __str__(self):
        return f"{self.name} ({self.weightage}%)"


class IncentivePolicy(models.Model):
    class CalculationMode(models.TextChoices):
        PROPORTIONAL = 'PROPORTIONAL', 'Proportional'
        SLAB_BASED = 'SLAB_BASED', 'Slab Based'

    class EvaluationFrequency(models.TextChoices):
        MONTHLY = 'MONTHLY', 'Monthly'
        QUARTERLY = 'QUARTERLY', 'Quarterly'
        SEMI_ANNUAL = 'SEMI_ANNUAL', 'Semi-Annual'
        ANNUAL = 'ANNUAL', 'Annual'
        PROJECT_END = 'PROJECT_END', 'Project End'

    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    is_demo_policy = models.BooleanField(default=False)
    calculation_mode = models.CharField(
        max_length=20,
        choices=CalculationMode.choices,
        default=CalculationMode.PROPORTIONAL,
    )
    max_variable_amount = models.DecimalField(max_digits=12, decimal_places=2, default=5000)
    min_eligibility_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=60,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    incentive_cap = models.DecimalField(max_digits=12, decimal_places=2, default=5000)
    evaluation_frequency = models.CharField(
        max_length=20,
        choices=EvaluationFrequency.choices,
        default=EvaluationFrequency.QUARTERLY,
    )
    eligibility_rules = models.TextField(blank=True)
    slabs = models.JSONField(default=list, blank=True)
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)
    version = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-effective_from', '-version']

    def __str__(self):
        return f"{self.name} (v{self.version})"


class PerformanceEvaluation(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        MANAGER_EVALUATION = 'MANAGER_EVALUATION', 'Manager Evaluation'
        HR_REVIEW = 'HR_REVIEW', 'HR Review'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        REVISION_REQUESTED = 'REVISION_REQUESTED', 'Revision Requested'

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='pbvp_evaluations')
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='pbvp_evaluations')
    evaluator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='conducted_evaluations',
    )
    kpi_policy = models.ForeignKey(KPIPolicy, on_delete=models.PROTECT, related_name='evaluations')
    evaluation_period = models.CharField(max_length=80)
    overall_score = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    manager_feedback = models.TextField(blank=True)
    employee_achievements = models.TextField(blank=True)
    improvement_areas = models.TextField(blank=True)
    supporting_document = models.FileField(upload_to='pbvp/evaluation_docs/', null=True, blank=True)
    status = models.CharField(max_length=25, choices=Status.choices, default=Status.DRAFT, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.employee.full_name} - {self.project.project_id} ({self.evaluation_period})"


class EvaluationKPIScore(models.Model):
    evaluation = models.ForeignKey(PerformanceEvaluation, on_delete=models.CASCADE, related_name='kpi_scores')
    kpi = models.ForeignKey(KPI, on_delete=models.PROTECT)
    score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    weighted_score = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    comments = models.TextField(blank=True)

    class Meta:
        unique_together = ('evaluation', 'kpi')

    def save(self, *args, **kwargs):
        self.weighted_score = (self.score * self.kpi.weightage) / 100
        super().save(*args, **kwargs)


class VariableCalculation(models.Model):
    evaluation = models.OneToOneField(
        PerformanceEvaluation,
        on_delete=models.CASCADE,
        related_name='variable_calculation',
    )
    incentive_policy = models.ForeignKey(IncentivePolicy, on_delete=models.PROTECT)
    performance_score = models.DecimalField(max_digits=6, decimal_places=2)
    max_eligible_amount = models.DecimalField(max_digits=12, decimal_places=2)
    payout_percentage = models.DecimalField(max_digits=6, decimal_places=2)
    calculated_incentive = models.DecimalField(max_digits=12, decimal_places=2)
    calculation_mode = models.CharField(max_length=20)
    policy_version = models.PositiveIntegerField(default=1)
    formula_snapshot = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Calc #{self.id} - {self.evaluation.employee.full_name}: {self.calculated_incentive}"


class PayoutRecord(models.Model):
    class Status(models.TextChoices):
        APPROVED_PENDING_PAYOUT = 'APPROVED_PENDING_PAYOUT', 'Approved (Pending Payout)'
        RECORDED = 'RECORDED', 'Recorded'

    calculation = models.OneToOneField(
        VariableCalculation,
        on_delete=models.CASCADE,
        related_name='payout_record',
    )
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='payout_records')
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='payout_records')
    approved_amount = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.APPROVED_PENDING_PAYOUT)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='approved_payouts',
    )
    approved_at = models.DateTimeField(auto_now_add=True)
    remarks = models.TextField(blank=True)

    class Meta:
        ordering = ['-approved_at']

    def __str__(self):
        return f"Payout {self.employee.full_name} - {self.approved_amount}"
