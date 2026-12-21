from datetime import timedelta
from django.db.models import Avg, Count, Q, Sum
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from audit_logs.models import AuditLog
from departments.models import Department
from employees.models import Employee
from pbvp.models import PayoutRecord, PerformanceEvaluation, PerformanceTarget
from projects.models import Project
from timesheets.models import TimesheetEntry


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        today = timezone.localdate()

        emp_qs = Employee.objects.filter(employment_status=Employee.EmploymentStatus.ACTIVE)
        proj_qs = Project.objects.all()
        eval_qs = PerformanceEvaluation.objects.all()
        payout_qs = PayoutRecord.objects.all()
        ts_qs = TimesheetEntry.objects.all()

        if user.is_employee:
            emp_qs = emp_qs.filter(user=user)
            proj_qs = proj_qs.filter(assignments__employee__user=user).distinct()
            eval_qs = eval_qs.filter(employee__user=user)
            payout_qs = payout_qs.filter(employee__user=user)
            ts_qs = ts_qs.filter(employee__user=user)
        elif user.is_manager:
            proj_qs = proj_qs.filter(Q(project_manager__user=user) | Q(assignments__employee__user=user)).distinct()
            eval_qs = eval_qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user)).distinct()
            payout_qs = payout_qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user)).distinct()
            ts_qs = ts_qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user)).distinct()

        # PBVP KPIs (independent of timesheets)
        active_projects = proj_qs.filter(status=Project.Status.ACTIVE).count()
        completed_projects = proj_qs.filter(status=Project.Status.COMPLETED).count()
        pending_evaluations = eval_qs.filter(
            status__in=[PerformanceEvaluation.Status.DRAFT, PerformanceEvaluation.Status.MANAGER_EVALUATION, PerformanceEvaluation.Status.HR_REVIEW]
        ).count()
        avg_score = eval_qs.aggregate(avg=Avg('overall_score'))['avg'] or 0
        total_incentives = payout_qs.aggregate(total=Sum('approved_amount'))['total'] or 0

        # Timesheet KPIs (independent of PBVP)
        pending_timesheets = ts_qs.filter(
            submission_status__in=[TimesheetEntry.SubmissionStatus.SUBMITTED, TimesheetEntry.SubmissionStatus.MANAGER_REVIEW]
        ).count()
        total_hours = ts_qs.aggregate(total=Sum('total_working_hours'))['total'] or 0

        # Project performance chart
        project_perf = list(
            eval_qs.values('project__name').annotate(avg_score=Avg('overall_score'), count=Count('id')).order_by('-avg_score')[:6]
        )

        # Department-wise performance
        dept_perf = list(
            Department.objects.annotate(
                avg_score=Avg('employees__pbvp_evaluations__overall_score'),
                employee_count=Count('employees', distinct=True),
            ).values('name', 'avg_score', 'employee_count')[:6]
        )

        # Timesheet activity last 7 days
        week_ago = today - timedelta(days=6)
        ts_activity = list(
            ts_qs.filter(date__gte=week_ago, date__lte=today)
            .values('date')
            .annotate(hours=Sum('total_working_hours'))
            .order_by('date')
        )

        # Upcoming deadlines
        upcoming_deadlines = list(
            PerformanceTarget.objects.filter(deadline__gte=today)
            .exclude(completion_status=PerformanceTarget.CompletionStatus.ACHIEVED)
            .values('id', 'target_name', 'deadline', 'employee__full_name', 'project__name')
            .order_by('deadline')[:5]
        )

        # Recent activities
        recent_activities = list(
            AuditLog.objects.values('id', 'action', 'entity_type', 'created_at', 'actor__email')[:6]
        )

        return Response({
            'summary': {
                'total_employees': emp_qs.count(),
                'active_projects': active_projects,
                'completed_projects': completed_projects,
                'pending_evaluations': pending_evaluations,
                'average_performance_score': round(float(avg_score), 2),
                'total_approved_incentives': float(total_incentives),
                'pending_timesheet_approvals': pending_timesheets,
                'total_working_hours': float(total_hours),
            },
            'pbvp_analytics': {
                'project_performance': project_perf,
                'department_performance': dept_perf,
            },
            'timesheet_analytics': {
                'daily_activity': ts_activity,
            },
            'upcoming_deadlines': upcoming_deadlines,
            'recent_activities': recent_activities,
        })


class PBVPReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        evals = PerformanceEvaluation.objects.select_related('employee', 'project', 'employee__department')
        if request.user.is_employee:
            evals = evals.filter(employee__user=request.user)
        elif request.user.is_manager:
            evals = evals.filter(Q(employee__user=request.user) | Q(employee__reporting_manager__user=request.user)).distinct()

        dept_id = request.query_params.get('department')
        if dept_id:
            evals = evals.filter(employee__department_id=dept_id)

        by_employee = list(
            evals.values('employee__employee_id', 'employee__full_name', 'employee__department__name')
            .annotate(avg_score=Avg('overall_score'), evaluations=Count('id'))
            .order_by('-avg_score')
        )
        by_project = list(
            evals.values('project__project_id', 'project__name')
            .annotate(avg_score=Avg('overall_score'), evaluations=Count('id'))
            .order_by('-avg_score')
        )
        return Response({
            'employee_performance': by_employee,
            'project_performance': by_project,
        })


class TimesheetReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        entries = TimesheetEntry.objects.select_related('employee', 'project', 'employee__department')
        if request.user.is_employee:
            entries = entries.filter(employee__user=request.user)
        elif request.user.is_manager:
            entries = entries.filter(Q(employee__user=request.user) | Q(employee__reporting_manager__user=request.user)).distinct()

        by_employee = list(
            entries.values('employee__employee_id', 'employee__full_name', 'employee__department__name')
            .annotate(total_hours=Sum('total_working_hours'), entries_count=Count('id'))
            .order_by('-total_hours')
        )
        by_project = list(
            entries.values('project__project_id', 'project__name')
            .annotate(total_hours=Sum('total_working_hours'), entries_count=Count('id'))
            .order_by('-total_hours')
        )
        return Response({
            'employee_hours': by_employee,
            'project_hours': by_project,
        })
