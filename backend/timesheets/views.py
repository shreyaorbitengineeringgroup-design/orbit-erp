import csv
from datetime import date, timedelta
from django.db import transaction
from django.db.models import Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from openpyxl import Workbook
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsManagerOrAbove
from audit_logs.utils import log_audit
from .models import TimesheetEntry
from .serializers import TimesheetEntrySerializer


class TimesheetEntryViewSet(viewsets.ModelViewSet):
    queryset = TimesheetEntry.objects.select_related('employee', 'employee__department', 'project', 'reviewed_by').all()
    serializer_class = TimesheetEntrySerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['employee', 'project', 'date', 'submission_status', 'work_category', 'work_location']
    search_fields = ['task_name', 'work_description', 'employee__full_name', 'project__name']
    ordering_fields = ['date', 'start_time', 'total_working_hours', 'submission_status']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()

        if user.is_super_admin or user.is_hr:
            pass
        elif user.is_manager:
            qs = qs.filter(Q(employee__user=user) | Q(employee__reporting_manager__user=user)).distinct()
        else:
            qs = qs.filter(employee__user=user)

        month = self.request.query_params.get('month')  # YYYY-MM
        if month and len(month) == 7:
            year, m = month.split('-')
            qs = qs.filter(date__year=int(year), date__month=int(m))

        date_from = self.request.query_params.get('date_from')
        if date_from:
            qs = qs.filter(date__gte=date_from)

        date_to = self.request.query_params.get('date_to')
        if date_to:
            qs = qs.filter(date__lte=date_to)

        dept = self.request.query_params.get('department')
        if dept:
            qs = qs.filter(employee__department_id=dept)

        return qs

    def perform_create(self, serializer):
        user = self.request.user
        emp = serializer.validated_data.get('employee')
        if user.is_employee:
            profile = getattr(user, 'employee_profile', None)
            if not profile:
                raise ValidationError({'detail': 'No employee profile linked to your account.'})
            if emp and emp != profile:
                raise PermissionDenied('Employees can only create their own timesheet entries.')
            serializer.save(employee=profile)
        else:
            if not emp:
                profile = getattr(user, 'employee_profile', None)
                if not profile:
                    raise ValidationError({'employee': 'Employee is required.'})
                serializer.save(employee=profile)
            else:
                serializer.save()

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.is_employee and instance.employee.user != request.user:
            raise PermissionDenied('You can only edit your own timesheet entries.')
        if instance.is_locked:
            return Response(
                {'detail': 'Approved timesheets are locked and cannot be edited.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.is_employee and instance.employee.user != request.user:
            raise PermissionDenied('You can only delete your own timesheet entries.')
        if instance.is_locked:
            return Response(
                {'detail': 'Approved timesheets are locked and cannot be deleted.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        entry = self.get_object()
        if entry.is_locked:
            return Response({'detail': 'Timesheet is already locked.'}, status=status.HTTP_400_BAD_REQUEST)
        entry.submission_status = TimesheetEntry.SubmissionStatus.SUBMITTED
        entry.save(update_fields=['submission_status', 'updated_at'])
        log_audit(request.user, 'SUBMIT_TIMESHEET', 'TimesheetEntry', entry.id, {'date': str(entry.date)})
        return Response(self.get_serializer(entry).data)

    @action(detail=False, methods=['post'], url_path='bulk-submit')
    def bulk_submit(self, request):
        qs = self.filter_queryset(self.get_queryset()).filter(
            submission_status__in=[TimesheetEntry.SubmissionStatus.DRAFT, TimesheetEntry.SubmissionStatus.REJECTED],
            is_locked=False,
        )
        ids = request.data.get('ids')
        if isinstance(ids, list) and ids:
            qs = qs.filter(id__in=ids)
        count = qs.update(submission_status=TimesheetEntry.SubmissionStatus.SUBMITTED)
        log_audit(request.user, 'BULK_SUBMIT_TIMESHEET', 'TimesheetEntry', '', {'count': count})
        return Response({'submitted': count})

    @action(detail=True, methods=['post'], permission_classes=[IsManagerOrAbove])
    def approve(self, request, pk=None):
        with transaction.atomic():
            entry = self.get_object()
            entry.submission_status = TimesheetEntry.SubmissionStatus.APPROVED
            entry.is_locked = True
            entry.manager_comment = request.data.get('comment', '')
            entry.reviewed_by = request.user
            entry.reviewed_at = timezone.now()
            entry.save()
            log_audit(request.user, 'APPROVE_TIMESHEET', 'TimesheetEntry', entry.id, {'hours': str(entry.total_working_hours)})
        return Response(self.get_serializer(entry).data)

    @action(detail=True, methods=['post'], permission_classes=[IsManagerOrAbove])
    def reject(self, request, pk=None):
        with transaction.atomic():
            entry = self.get_object()
            entry.submission_status = TimesheetEntry.SubmissionStatus.REJECTED
            entry.is_locked = False
            entry.manager_comment = request.data.get('comment', 'Corrections requested.')
            entry.reviewed_by = request.user
            entry.reviewed_at = timezone.now()
            entry.save()
            log_audit(request.user, 'REJECT_TIMESHEET', 'TimesheetEntry', entry.id, {'comment': entry.manager_comment})
        return Response(self.get_serializer(entry).data)

    @action(detail=False, methods=['get'])
    def summary(self, request):
        mode = request.query_params.get('mode', 'weekly')
        ref_str = request.query_params.get('date')
        ref_date = date.fromisoformat(ref_str) if ref_str else timezone.localdate()

        if mode == 'monthly':
            start_date = ref_date.replace(day=1)
            if start_date.month == 12:
                end_date = start_date.replace(year=start_date.year + 1, month=1, day=1) - timedelta(days=1)
            else:
                end_date = start_date.replace(month=start_date.month + 1, day=1) - timedelta(days=1)
        else:
            start_date = ref_date - timedelta(days=ref_date.weekday())
            end_date = start_date + timedelta(days=6)

        qs = self.filter_queryset(self.get_queryset()).filter(date__gte=start_date, date__lte=end_date)
        total_hours = qs.aggregate(total=Sum('total_working_hours'))['total'] or 0
        overtime_hours = max(0, float(total_hours) - (40.0 if mode == 'weekly' else 160.0))
        daily_breakdown = list(
            qs.values('date').annotate(hours=Sum('total_working_hours')).order_by('date')
        )
        return Response({
            'mode': mode,
            'start_date': str(start_date),
            'end_date': str(end_date),
            'total_hours': float(total_hours),
            'overtime_hours': round(overtime_hours, 2),
            'daily_breakdown': daily_breakdown,
        })

    @action(detail=False, methods=['get'], url_path='export-csv')
    def export_csv(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="timesheets.csv"'
        writer = csv.writer(response)
        writer.writerow(['S.No', 'Employee', 'Date', 'Project', 'Task / Work Description', 'Start Time', 'End Time', 'Break (min)', 'Total Hours', 'Work Status', 'Remarks', 'Approval Status'])
        for idx, item in enumerate(self.filter_queryset(self.get_queryset()), start=1):
            writer.writerow([
                idx,
                item.employee.full_name,
                item.date,
                item.project.name if item.project else '-',
                item.task_name,
                item.start_time,
                item.end_time,
                item.break_duration_minutes,
                item.total_working_hours,
                item.task_status,
                item.remarks,
                item.submission_status,
            ])
        return response

    @action(detail=False, methods=['get'], url_path='export-excel')
    def export_excel(self, request):
        wb = Workbook()
        ws = wb.active
        ws.title = 'Timesheets'
        ws.append(['S.No', 'Employee', 'Date', 'Project', 'Task / Work Description', 'Start Time', 'End Time', 'Break (min)', 'Total Hours', 'Work Status', 'Remarks', 'Approval Status'])
        for idx, item in enumerate(self.filter_queryset(self.get_queryset()), start=1):
            ws.append([
                idx,
                item.employee.full_name,
                str(item.date),
                item.project.name if item.project else '-',
                item.task_name,
                str(item.start_time)[:5],
                str(item.end_time)[:5],
                item.break_duration_minutes,
                float(item.total_working_hours),
                item.task_status,
                item.remarks,
                item.submission_status,
            ])
        response = HttpResponse(content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        response['Content-Disposition'] = 'attachment; filename="timesheets.xlsx"'
        wb.save(response)
        return response

    @action(detail=False, methods=['get'], url_path='export-pdf')
    def export_pdf(self, request):
        response = HttpResponse(content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="timesheets.pdf"'
        p = canvas.Canvas(response, pagesize=letter)
        p.setFont('Helvetica-Bold', 14)
        p.drawString(40, 760, 'Timesheet Report')
        p.setFont('Helvetica', 9)
        y = 735
        for item in self.filter_queryset(self.get_queryset())[:45]:
            line = f"{item.date} | {item.employee.full_name} | {item.task_name[:35]} | {item.total_working_hours}h | {item.submission_status}"
            p.drawString(40, y, line)
            y -= 15
            if y < 50:
                p.showPage()
                y = 760
        p.save()
        return response
