from datetime import date, time, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from approvals.models import PBVPApprovalAction, PBVPApprovalRequest
from audit_logs.models import AuditLog
from departments.models import Department
from employees.models import Employee
from notifications.models import Notification
from pbvp.models import (
    EvaluationKPIScore,
    IncentivePolicy,
    KPI,
    KPIPolicy,
    PayoutRecord,
    PerformanceEvaluation,
    PerformanceTarget,
)
from pbvp.services import calculate_variable_incentive
from projects.models import Project, ProjectAssignment
from timesheets.models import TimesheetEntry

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed realistic demonstration data for Orbit Workforce'

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write('Seeding Orbit Workforce demo data...')

        # 1. Users for all 4 roles
        admin_user, _ = User.objects.get_or_create(
            email='admin@orbitworkforce.com',
            defaults={
                'username': 'superadmin',
                'first_name': 'Elena',
                'last_name': 'Vance',
                'role': User.Role.SUPER_ADMIN,
                'is_staff': True,
                'is_superuser': True,
            },
        )
        admin_user.set_password('OrbitPassword123!')
        admin_user.save()

        hr_user, _ = User.objects.get_or_create(
            email='hr@orbitworkforce.com',
            defaults={
                'username': 'hrlead',
                'first_name': 'Marcus',
                'last_name': 'Chen',
                'role': User.Role.HR,
            },
        )
        hr_user.set_password('OrbitPassword123!')
        hr_user.save()

        mgr_user, _ = User.objects.get_or_create(
            email='manager@orbitworkforce.com',
            defaults={
                'username': 'engmanager',
                'first_name': 'Sophia',
                'last_name': 'Patel',
                'role': User.Role.MANAGER,
            },
        )
        mgr_user.set_password('OrbitPassword123!')
        mgr_user.save()

        emp_user, _ = User.objects.get_or_create(
            email='employee@orbitworkforce.com',
            defaults={
                'username': 'alexrivera',
                'first_name': 'Alex',
                'last_name': 'Rivera',
                'role': User.Role.EMPLOYEE,
            },
        )
        emp_user.set_password('OrbitPassword123!')
        emp_user.save()

        # 2. Departments
        eng_dept, _ = Department.objects.get_or_create(
            code='ENG',
            defaults={'name': 'Engineering', 'description': 'Core platform & product engineering', 'head': mgr_user},
        )
        prod_dept, _ = Department.objects.get_or_create(
            code='PROD',
            defaults={'name': 'Product & Design', 'description': 'Product strategy & UX design', 'head': admin_user},
        )
        hr_dept, _ = Department.objects.get_or_create(
            code='HR',
            defaults={'name': 'People Operations', 'description': 'Human resources & talent', 'head': hr_user},
        )

        # 3. Employees
        today = date.today()
        Employee.objects.get_or_create(
            employee_id='EMP-1000',
            defaults={
                'user': admin_user,
                'full_name': 'Elena Vance',
                'email': admin_user.email,
                'phone_number': '+1-555-0100',
                'department': eng_dept,
                'designation': 'System Administrator',
                'joining_date': today - timedelta(days=1000),
                'employment_status': Employee.EmploymentStatus.ACTIVE,
                'role': 'SUPER_ADMIN',
            },
        )
        mgr_emp, _ = Employee.objects.get_or_create(
            employee_id='EMP-1001',
            defaults={
                'user': mgr_user,
                'full_name': 'Sophia Patel',
                'email': mgr_user.email,
                'phone_number': '+1-555-0101',
                'department': eng_dept,
                'designation': 'Engineering Manager',
                'joining_date': today - timedelta(days=900),
                'employment_status': Employee.EmploymentStatus.ACTIVE,
                'role': 'MANAGER',
            },
        )
        emp1, _ = Employee.objects.get_or_create(
            employee_id='EMP-1002',
            defaults={
                'user': emp_user,
                'full_name': 'Alex Rivera',
                'email': emp_user.email,
                'phone_number': '+1-555-0102',
                'department': eng_dept,
                'designation': 'Senior Software Engineer',
                'reporting_manager': mgr_emp,
                'joining_date': today - timedelta(days=450),
                'employment_status': Employee.EmploymentStatus.ACTIVE,
                'role': 'EMPLOYEE',
            },
        )
        emp2, _ = Employee.objects.get_or_create(
            employee_id='EMP-1003',
            defaults={
                'user': hr_user,
                'full_name': 'Marcus Chen',
                'email': hr_user.email,
                'phone_number': '+1-555-0103',
                'department': hr_dept,
                'designation': 'HR Business Partner',
                'joining_date': today - timedelta(days=600),
                'employment_status': Employee.EmploymentStatus.ACTIVE,
                'role': 'HR',
            },
        )

        # 4. Projects
        proj1, _ = Project.objects.get_or_create(
            project_id='PRJ-2026-01',
            defaults={
                'name': 'Orbit Cloud Core v2',
                'description': 'Next-gen distributed microservices migration',
                'department': eng_dept,
                'project_manager': mgr_emp,
                'start_date': today - timedelta(days=60),
                'end_date': today + timedelta(days=60),
                'priority': Project.Priority.HIGH,
                'status': Project.Status.ACTIVE,
                'expected_deliverables': 'Zero-downtime migration & API gateway',
                'budget': Decimal('250000.00'),
                'max_variable_incentive': Decimal('6000.00'),
                'review_period': Project.ReviewPeriod.QUARTERLY,
            },
        )
        proj2, _ = Project.objects.get_or_create(
            project_id='PRJ-2026-02',
            defaults={
                'name': 'Design System Refresh',
                'description': 'Unified enterprise UI component library',
                'department': prod_dept,
                'project_manager': mgr_emp,
                'start_date': today - timedelta(days=120),
                'end_date': today - timedelta(days=10),
                'priority': Project.Priority.MEDIUM,
                'status': Project.Status.COMPLETED,
                'expected_deliverables': 'Figma tokens & React component kit',
                'budget': Decimal('95000.00'),
                'max_variable_incentive': Decimal('3500.00'),
                'review_period': Project.ReviewPeriod.PROJECT_END,
            },
        )
        ProjectAssignment.objects.get_or_create(project=proj1, employee=emp1, defaults={'role_in_project': 'Lead Backend'})
        ProjectAssignment.objects.get_or_create(project=proj2, employee=emp1, defaults={'role_in_project': 'UI Architect'})

        # 5. Default KPI Policy (100% total)
        kpi_policy, _ = KPIPolicy.objects.get_or_create(
            name='Standard Enterprise PBVP Policy (Demo)',
            defaults={
                'description': 'Default 5-pillar KPI policy totaling 100%',
                'is_active': True,
                'effective_from': today - timedelta(days=180),
            },
        )
        default_kpis = [
            ('Task completion', Decimal('30.00'), 'Delivery of assigned project milestones'),
            ('Work quality', Decimal('25.00'), 'Code quality, reliability, and defect rate'),
            ('Deadline achievement', Decimal('20.00'), 'On-time delivery against schedule'),
            ('Work efficiency', Decimal('15.00'), 'Resourcefulness and execution speed'),
            ('Professional contribution', Decimal('10.00'), 'Collaboration, mentoring, and ownership'),
        ]
        kpi_objs = []
        for name, weight, desc in default_kpis:
            kpi_obj, _ = KPI.objects.get_or_create(
                policy=kpi_policy,
                name=name,
                defaults={'weightage': weight, 'description': desc, 'is_active': True},
            )
            kpi_objs.append(kpi_obj)

        # 6. Demonstration Incentive Policies
        inc_policy, _ = IncentivePolicy.objects.get_or_create(
            name='Demo Proportional PBVP Policy 2026',
            defaults={
                'description': 'Demonstration proportional incentive policy. Not a hardcoded company rule.',
                'is_demo_policy': True,
                'calculation_mode': IncentivePolicy.CalculationMode.PROPORTIONAL,
                'max_variable_amount': Decimal('5000.00'),
                'min_eligibility_score': Decimal('60.00'),
                'incentive_cap': Decimal('5000.00'),
                'evaluation_frequency': IncentivePolicy.EvaluationFrequency.QUARTERLY,
                'eligibility_rules': 'Minimum 60% overall KPI score required.',
                'effective_from': today - timedelta(days=90),
                'version': 1,
                'is_active': True,
            },
        )

        # 7. Performance Targets
        PerformanceTarget.objects.get_or_create(
            project=proj1,
            employee=emp1,
            target_name='API Gateway Latency < 50ms',
            defaults={
                'description': 'Optimize p95 gateway latency under 50ms',
                'expected_outcome': 'Sub-50ms p95 response time',
                'measurement_criteria': 'Load test benchmark',
                'target_value': Decimal('100.00'),
                'actual_achievement': Decimal('92.00'),
                'weightage': Decimal('50.00'),
                'deadline': today + timedelta(days=14),
                'completion_status': PerformanceTarget.CompletionStatus.IN_PROGRESS,
            },
        )

        # 8. Performance Evaluation + Calculation + Approval + Payout
        eval_obj, created = PerformanceEvaluation.objects.get_or_create(
            employee=emp1,
            project=proj2,
            evaluation_period='Q4 2026',
            defaults={
                'evaluator': mgr_user,
                'kpi_policy': kpi_policy,
                'overall_score': Decimal('88.50'),
                'manager_feedback': 'Strong execution and clean architecture delivery.',
                'employee_achievements': 'Delivered 100% of design tokens ahead of schedule.',
                'improvement_areas': 'Increase automated visual regression coverage.',
                'status': PerformanceEvaluation.Status.APPROVED,
            },
        )
        if created:
            sample_scores = [90, 88, 92, 85, 85]
            total = Decimal('0.00')
            for kpi_obj, sc in zip(kpi_objs, sample_scores):
                ek = EvaluationKPIScore.objects.create(evaluation=eval_obj, kpi=kpi_obj, score=Decimal(str(sc)))
                total += ek.weighted_score
            eval_obj.overall_score = total
            eval_obj.save(update_fields=['overall_score'])

            calc = calculate_variable_incentive(eval_obj, inc_policy)
            req = PBVPApprovalRequest.objects.create(
                evaluation=eval_obj,
                current_stage=PBVPApprovalRequest.Stage.APPROVED,
                submitted_by=mgr_user,
            )
            PBVPApprovalAction.objects.create(
                approval_request=req,
                actor=hr_user,
                action='FINAL_APPROVE',
                from_stage='HR_REVIEW',
                to_stage='APPROVED',
                comments='Approved for Q4 payout record.',
            )
            PayoutRecord.objects.create(
                calculation=calc,
                employee=emp1,
                project=proj2,
                approved_amount=calc.calculated_incentive,
                status=PayoutRecord.Status.APPROVED_PENDING_PAYOUT,
                approved_by=hr_user,
                remarks='Q4 2026 PBVP approved payout record',
            )

        # 9. Independent Timesheet Entries
        for offset in range(5):
            d = today - timedelta(days=offset)
            TimesheetEntry.objects.get_or_create(
                employee=emp1,
                date=d,
                task_name=f'Core API & UI Sprint Task #{offset + 1}',
                defaults={
                    'project': proj1,
                    'work_category': TimesheetEntry.WorkCategory.PROJECT_WORK,
                    'work_description': 'Implemented and tested service endpoints',
                    'start_time': time(9, 0),
                    'end_time': time(17, 30),
                    'break_duration_minutes': 30,
                    'work_location': TimesheetEntry.WorkLocation.HYBRID,
                    'task_status': TimesheetEntry.TaskStatus.COMPLETED,
                    'submission_status': TimesheetEntry.SubmissionStatus.APPROVED if offset > 1 else TimesheetEntry.SubmissionStatus.SUBMITTED,
                    'is_locked': offset > 1,
                },
            )

        Notification.objects.get_or_create(
            recipient=emp_user,
            title='Welcome to Orbit Workforce',
            defaults={
                'message': 'Your PBVP & Timesheet workspace is ready.',
                'category': Notification.Category.SYSTEM,
            },
        )
        AuditLog.objects.get_or_create(
            actor=admin_user,
            action='SEED_DEMO_DATA',
            entity_type='System',
            entity_id='1',
            defaults={'details': {'note': 'Initial demonstration dataset seeded'}},
        )

        self.stdout.write(self.style.SUCCESS('Orbit Workforce demo data seeded successfully!'))
