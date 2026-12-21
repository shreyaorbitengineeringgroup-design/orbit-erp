import csv
import io
from datetime import datetime
from django.contrib.auth import get_user_model
from django.db import transaction
from django.http import HttpResponse
from openpyxl import Workbook
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsHROrAdmin, IsReadOnlyOrHROrAdmin
from departments.models import Department
from .invites import send_bulk_invites_async, send_employee_invite_email
from .models import Employee
from .serializers import EmployeeDirectorySerializer, EmployeeSerializer

User = get_user_model()


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.select_related('department', 'reporting_manager', 'user').all()
    permission_classes = [IsReadOnlyOrHROrAdmin]
    pagination_class = None
    filterset_fields = ['department', 'employment_status', 'role']
    search_fields = ['employee_id', 'full_name', 'designation']
    ordering_fields = ['employee_id', 'full_name', 'joining_date', 'created_at']

    def get_serializer_class(self):
        user = self.request.user
        if user.is_super_admin or user.is_hr:
            return EmployeeSerializer
        return EmployeeDirectorySerializer

    def perform_create(self, serializer):
        raw_pw = (self.request.data.get('password') or '').strip() or None
        emp = serializer.save()
        send_employee_invite_email(emp, initial_password=raw_pw)

    @action(detail=True, methods=['post'], permission_classes=[IsHROrAdmin], url_path='resend-invite')
    def resend_invite(self, request, pk=None):
        emp = self.get_object()
        sent, invite_url, err = send_employee_invite_email(emp)
        return Response({'sent': sent, 'invite_url': invite_url, 'error': err})

    @action(detail=False, methods=['get', 'patch'], permission_classes=[IsAuthenticated], url_path='my-profile')
    def my_profile(self, request):
        emp = getattr(request.user, 'employee_profile', None)
        if not emp:
            return Response({'detail': 'No employee profile linked to this account.'}, status=status.HTTP_404_NOT_FOUND)
        if request.method == 'GET':
            return Response(EmployeeSerializer(emp).data)

        allowed_fields = {
            'phone_number', 'date_of_birth', 'gender', 'blood_group', 'personal_email',
            'current_address', 'permanent_address', 'city', 'state', 'postal_code',
            'emergency_contact_name', 'emergency_contact_relation', 'emergency_contact_phone',
            'highest_qualification', 'skills', 'linkedin_url', 'bio',
            'bank_name', 'account_number_last4', 'pan_or_tax_id',
        }
        payload = {k: v for k, v in request.data.items() if k in allowed_fields}
        serializer = EmployeeSerializer(emp, data=payload, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = serializer.save()
        required_for_complete = [
            instance.phone_number,
            instance.current_address,
            instance.emergency_contact_name,
            instance.emergency_contact_phone,
        ]
        instance.profile_completed = all(bool(str(x).strip()) for x in required_for_complete)
        instance.save(update_fields=['profile_completed'])
        return Response(EmployeeSerializer(instance).data)

    @action(detail=False, methods=['post'], permission_classes=[IsHROrAdmin], url_path='bulk-create')
    def bulk_create(self, request):
        items = request.data.get('employees', [])
        if not isinstance(items, list) or len(items) == 0:
            return Response({'detail': 'Provide a non-empty list of employees.'}, status=status.HTTP_400_BAD_REQUEST)

        created_count = 0
        with transaction.atomic():
            for item in items:
                serializer = EmployeeSerializer(data=item)
                serializer.is_valid(raise_exception=True)
                serializer.save()
                created_count += 1

        return Response({'created': created_count}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], permission_classes=[IsHROrAdmin], url_path='import-csv')
    def import_csv(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'detail': 'CSV file is required.'}, status=status.HTTP_400_BAD_REQUEST)

        decoded = file.read().decode('utf-8-sig')
        reader = csv.DictReader(io.StringIO(decoded))
        created_count = 0
        updated_count = 0
        invite_pairs = []

        with transaction.atomic():
            for row in reader:
                emp_id = (row.get('employee_id') or '').strip()
                email = (row.get('email') or '').strip()
                if not emp_id or not email:
                    continue

                dept = None
                dept_name = (row.get('department') or '').strip()
                if dept_name:
                    dept, _ = Department.objects.get_or_create(
                        name=dept_name,
                        defaults={'code': dept_name[:10].upper().replace(' ', '_')},
                    )

                joining_str = (row.get('joining_date') or '').strip()
                joining_date = datetime.today().date()
                for fmt in ('%Y-%m-%d', '%d-%m-%Y', '%d/%m/%Y'):
                    if joining_str:
                        try:
                            joining_date = datetime.strptime(joining_str, fmt).date()
                            break
                        except ValueError:
                            continue

                defaults = {
                    'full_name': (row.get('full_name') or email).strip(),
                    'email': email,
                    'phone_number': (row.get('phone_number') or '').strip(),
                    'department': dept,
                    'designation': (row.get('designation') or 'Associate').strip(),
                    'joining_date': joining_date,
                    'employment_status': (row.get('employment_status') or 'ACTIVE').strip().upper(),
                    'role': (row.get('role') or 'EMPLOYEE').strip().upper(),
                }
                emp, created = Employee.objects.update_or_create(employee_id=emp_id, defaults=defaults)
                raw_pw = (row.get('password') or '').strip() or None
                if raw_pw and not emp.user:
                    parts = emp.full_name.strip().split(' ', 1)
                    base_username = email.split('@')[0]
                    username = base_username
                    if User.objects.filter(username=username).exclude(email=email).exists():
                        username = f"{base_username}_{emp_id.lower()}"
                    u, _ = User.objects.get_or_create(
                        email=email,
                        defaults={
                            'username': username,
                            'first_name': parts[0],
                            'last_name': parts[1] if len(parts) > 1 else '',
                            'role': defaults['role'],
                        },
                    )
                    u.set_password(raw_pw)
                    u.role = defaults['role']
                    u.save()
                    emp.user = u
                    emp.save(update_fields=['user'])

                invite_pairs.append((emp, raw_pw))
                if created:
                    created_count += 1
                else:
                    updated_count += 1

        send_bulk_invites_async(invite_pairs)

        return Response(
            {
                'created': created_count,
                'updated': updated_count,
                'invites_queued': len([p for p in invite_pairs if not p[0].email.lower().endswith('@example.com')]),
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=['get'], permission_classes=[IsHROrAdmin], url_path='export-excel')
    def export_excel(self, request):
        wb = Workbook()
        ws = wb.active
        ws.title = 'Employees'
        headers = ['Employee ID', 'Full Name', 'Email', 'Phone', 'Department', 'Designation', 'Status', 'Role', 'Joining Date']
        ws.append(headers)

        for emp in self.filter_queryset(self.get_queryset()):
            ws.append([
                emp.employee_id,
                emp.full_name,
                emp.email,
                emp.phone_number,
                emp.department.name if emp.department else '',
                emp.designation,
                emp.employment_status,
                emp.role,
                str(emp.joining_date),
            ])

        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = 'attachment; filename="employees.xlsx"'
        wb.save(response)
        return response
