from datetime import date, time
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase
from employees.models import Employee
from .models import TimesheetEntry

User = get_user_model()


class TimesheetTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='ts_emp', email='ts@test.com', password='Password123!')
        self.emp = Employee.objects.create(
            user=self.user,
            employee_id='EMP-901',
            full_name='TS Employee',
            email='ts@test.com',
            designation='Analyst',
            joining_date=date.today(),
        )

    def test_auto_hours_calculation(self):
        entry = TimesheetEntry.objects.create(
            employee=self.emp,
            date=date.today(),
            task_name='Data Analysis',
            start_time=time(9, 0),
            end_time=time(17, 30),
            break_duration_minutes=30,
        )
        self.assertEqual(entry.total_working_hours, Decimal('8.00'))
