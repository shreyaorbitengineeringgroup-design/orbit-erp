from datetime import date, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from departments.models import Department
from employees.models import Employee
from projects.models import Project
from .models import EvaluationKPIScore, IncentivePolicy, KPI, KPIPolicy, PerformanceEvaluation
from .services import calculate_variable_incentive

User = get_user_model()


class PBVPCalculationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='emp1', email='emp1@test.com', password='Password123!')
        self.dept = Department.objects.create(code='ENG', name='Engineering')
        self.emp = Employee.objects.create(
            user=self.user,
            employee_id='EMP-900',
            full_name='Test Employee',
            email='emp1@test.com',
            department=self.dept,
            designation='Engineer',
            joining_date=date.today(),
        )
        self.proj = Project.objects.create(
            project_id='PRJ-900',
            name='Test Project',
            department=self.dept,
            start_date=date.today(),
            end_date=date.today() + timedelta(days=30),
            max_variable_incentive=Decimal('4000.00'),
        )
        self.kpi_policy = KPIPolicy.objects.create(name='Test Policy', effective_from=date.today())
        self.kpi1 = KPI.objects.create(policy=self.kpi_policy, name='Quality', weightage=Decimal('60.00'))
        self.kpi2 = KPI.objects.create(policy=self.kpi_policy, name='Delivery', weightage=Decimal('40.00'))

    def test_proportional_incentive_calculation(self):
        eval_obj = PerformanceEvaluation.objects.create(
            employee=self.emp,
            project=self.proj,
            kpi_policy=self.kpi_policy,
            evaluation_period='Q1 2026',
            overall_score=Decimal('80.00'),
        )
        EvaluationKPIScore.objects.create(evaluation=eval_obj, kpi=self.kpi1, score=Decimal('80.00'))
        EvaluationKPIScore.objects.create(evaluation=eval_obj, kpi=self.kpi2, score=Decimal('80.00'))

        policy = IncentivePolicy.objects.create(
            name='Proportional Demo',
            calculation_mode=IncentivePolicy.CalculationMode.PROPORTIONAL,
            max_variable_amount=Decimal('5000.00'),
            min_eligibility_score=Decimal('60.00'),
            incentive_cap=Decimal('5000.00'),
            effective_from=date.today(),
        )
        calc = calculate_variable_incentive(eval_obj, policy)
        # Project max_variable_incentive is 4000, score is 80 => 3200.00
        self.assertEqual(calc.calculated_incentive, Decimal('3200.00'))
