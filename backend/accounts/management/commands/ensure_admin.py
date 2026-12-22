import os
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()


class Command(BaseCommand):
    help = 'Ensure default Super Admin user exists for initial sign-in'

    def handle(self, *args, **options):
        if User.objects.filter(is_superuser=True).exists():
            self.stdout.write('Superuser already exists.')
            return

        username = os.getenv('DEFAULT_ADMIN_USERNAME', 'admin')
        email = os.getenv('DEFAULT_ADMIN_EMAIL', 'admin@company.local')
        password = os.getenv('DEFAULT_ADMIN_PASSWORD', 'admin@2026')

        User.objects.create_superuser(
            username=username,
            email=email,
            password=password,
            first_name='System',
            last_name='Admin',
            role=User.Role.SUPER_ADMIN,
        )
        self.stdout.write(self.style.SUCCESS(f'Created default admin: {username} ({email})'))
