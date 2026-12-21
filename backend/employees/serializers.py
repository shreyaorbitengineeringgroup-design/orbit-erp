from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from .models import Employee

User = get_user_model()


class EmployeeDirectorySerializer(serializers.ModelSerializer):
    """Read-only directory serializer for non-admin users (no private email/phone/joining_date)."""
    department_name = serializers.CharField(source='department.name', read_only=True)

    class Meta:
        model = Employee
        fields = [
            'id',
            'employee_id',
            'full_name',
            'department',
            'department_name',
            'designation',
            'role',
            'employment_status',
        ]


class EmployeeSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source='department.name', read_only=True)
    reporting_manager_name = serializers.CharField(source='reporting_manager.full_name', read_only=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True, min_length=8)

    class Meta:
        model = Employee
        fields = [
            'id',
            'user',
            'employee_id',
            'full_name',
            'profile_photo',
            'email',
            'phone_number',
            'department',
            'department_name',
            'designation',
            'reporting_manager',
            'reporting_manager_name',
            'joining_date',
            'employment_status',
            'role',
            'password',
            'date_of_birth',
            'gender',
            'blood_group',
            'personal_email',
            'current_address',
            'permanent_address',
            'city',
            'state',
            'postal_code',
            'emergency_contact_name',
            'emergency_contact_relation',
            'emergency_contact_phone',
            'highest_qualification',
            'skills',
            'linkedin_url',
            'bio',
            'bank_name',
            'account_number_last4',
            'pan_or_tax_id',
            'profile_completed',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def create(self, validated_data):
        password = validated_data.pop('password', '').strip()
        with transaction.atomic():
            user = validated_data.get('user')
            if not user and password:
                email = validated_data['email']
                parts = validated_data['full_name'].strip().split(' ', 1)
                first_name = parts[0]
                last_name = parts[1] if len(parts) > 1 else ''
                user, created = User.objects.get_or_create(
                    email=email,
                    defaults={
                        'username': email.split('@')[0],
                        'first_name': first_name,
                        'last_name': last_name,
                        'role': validated_data.get('role', 'EMPLOYEE'),
                    },
                )
                user.set_password(password)
                user.role = validated_data.get('role', 'EMPLOYEE')
                user.save()
                validated_data['user'] = user
            return super().create(validated_data)
