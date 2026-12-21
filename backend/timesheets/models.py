from datetime import datetime
from decimal import Decimal
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from employees.models import Employee
from projects.models import Project


class TimesheetEntry(models.Model):
    class WorkCategory(models.TextChoices):
        PROJECT_WORK = 'PROJECT_WORK', 'Project Work'
        MEETING = 'MEETING', 'Meeting'
        RESEARCH = 'RESEARCH', 'Research'
        SUPPORT = 'SUPPORT', 'Support'
        TRAINING = 'TRAINING', 'Training'
        ADMIN = 'ADMIN', 'Administration'

    class WorkLocation(models.TextChoices):
        OFFICE = 'OFFICE', 'Office'
        REMOTE = 'REMOTE', 'Remote'
        HYBRID = 'HYBRID', 'Hybrid'
        CLIENT_SITE = 'CLIENT_SITE', 'Client Site'

    class TaskStatus(models.TextChoices):
        IN_PROGRESS = 'IN_PROGRESS', 'In Progress'
        COMPLETED = 'COMPLETED', 'Completed'
        BLOCKED = 'BLOCKED', 'Blocked'

    class SubmissionStatus(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        SUBMITTED = 'SUBMITTED', 'Submitted'
        MANAGER_REVIEW = 'MANAGER_REVIEW', 'Manager Review'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'

    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='timesheet_entries')
    date = models.DateField(db_index=True)
    project = models.ForeignKey(
        Project,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='timesheet_entries',
    )
    work_category = models.CharField(max_length=25, choices=WorkCategory.choices, default=WorkCategory.PROJECT_WORK)
    task_name = models.CharField(max_length=200)
    work_description = models.TextField(blank=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    break_duration_minutes = models.PositiveIntegerField(default=0)
    total_working_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    work_location = models.CharField(max_length=20, choices=WorkLocation.choices, default=WorkLocation.OFFICE)
    task_status = models.CharField(max_length=20, choices=TaskStatus.choices, default=TaskStatus.COMPLETED)
    remarks = models.TextField(blank=True)
    attachment = models.FileField(upload_to='timesheets/attachments/', null=True, blank=True)
    submission_status = models.CharField(
        max_length=20,
        choices=SubmissionStatus.choices,
        default=SubmissionStatus.DRAFT,
        db_index=True,
    )
    is_locked = models.BooleanField(default=False)
    manager_comment = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_timesheets',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-date', '-start_time']

    def clean(self):
        if self.end_time <= self.start_time:
            raise ValidationError('End time must be after start time.')
        dt_start = datetime.combine(self.date, self.start_time)
        dt_end = datetime.combine(self.date, self.end_time)
        total_minutes = (dt_end - dt_start).total_seconds() / 60.0 - self.break_duration_minutes
        if total_minutes < 0:
            raise ValidationError('Break duration cannot exceed total time.')

    def save(self, *args, **kwargs):
        dt_start = datetime.combine(self.date, self.start_time)
        dt_end = datetime.combine(self.date, self.end_time)
        total_minutes = max(0.0, (dt_end - dt_start).total_seconds() / 60.0 - self.break_duration_minutes)
        self.total_working_hours = Decimal(str(round(total_minutes / 60.0, 2)))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.employee.full_name} - {self.date} ({self.total_working_hours}h)"
