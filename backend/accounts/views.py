from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Q
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from django.core.signing import BadSignature, SignatureExpired
from employees.invites import verify_invite_token
from employees.models import Employee
from .permissions import IsHROrAdmin
from .serializers import (
    OrbitTokenObtainPairSerializer,
    PasswordChangeSerializer,
    UserCreateSerializer,
    UserSerializer,
)

User = get_user_model()


class OrbitTokenObtainPairView(TokenObtainPairView):
    serializer_class = OrbitTokenObtainPairSerializer


class EmployeeSignUpView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = (request.data.get('identifier') or request.data.get('email') or '').strip()
        password = (request.data.get('password') or '').strip()

        if not identifier or len(password) < 8:
            return Response(
                {'detail': 'Provide your work email / employee ID and a password (min 8 characters).'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        emp = Employee.objects.filter(
            Q(email__iexact=identifier) | Q(employee_id__iexact=identifier)
        ).first()

        if not emp:
            return Response(
                {'detail': 'You are not in the company employee list. Please contact your Admin.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if emp.employment_status == Employee.EmploymentStatus.TERMINATED:
            return Response(
                {'detail': 'This employee record is inactive. Please contact HR/Admin.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if emp.user or User.objects.filter(email__iexact=emp.email).exists():
            return Response(
                {'detail': 'An account already exists for this employee. Please Sign In instead.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            parts = emp.full_name.strip().split(' ', 1)
            user = User.objects.create_user(
                username=emp.email.split('@')[0],
                email=emp.email,
                password=password,
                first_name=parts[0],
                last_name=parts[1] if len(parts) > 1 else '',
                role=emp.role or User.Role.EMPLOYEE,
            )
            emp.user = user
            emp.save(update_fields=['user'])

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class AcceptInviteView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        token = (request.query_params.get('token') or '').strip()
        if not token:
            return Response({'detail': 'Invite token is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            emp_id = verify_invite_token(token)
            emp = Employee.objects.get(pk=emp_id)
        except (BadSignature, SignatureExpired, Employee.DoesNotExist):
            return Response({'detail': 'Invalid or expired invite link.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({
            'employee_id': emp.employee_id,
            'full_name': emp.full_name,
            'email': emp.email,
            'designation': emp.designation,
            'has_password': bool(emp.user),
        })

    def post(self, request):
        token = (request.data.get('token') or '').strip()
        password = (request.data.get('password') or '').strip()
        if not token:
            return Response({'detail': 'Invite token is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            emp_id = verify_invite_token(token)
            emp = Employee.objects.get(pk=emp_id)
        except (BadSignature, SignatureExpired, Employee.DoesNotExist):
            return Response({'detail': 'Invalid or expired invite link.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            if emp.user:
                user = emp.user
                if password:
                    if len(password) < 8:
                        return Response({'detail': 'Password must be at least 8 characters.'}, status=status.HTTP_400_BAD_REQUEST)
                    user.set_password(password)
                    user.save()
            else:
                if len(password) < 8:
                    return Response({'detail': 'Please set a password (min 8 characters).'}, status=status.HTTP_400_BAD_REQUEST)
                parts = emp.full_name.strip().split(' ', 1)
                user = User.objects.create_user(
                    username=emp.email.split('@')[0],
                    email=emp.email,
                    password=password,
                    first_name=parts[0],
                    last_name=parts[1] if len(parts) > 1 else '',
                    role=emp.role or User.Role.EMPLOYEE,
                )
                emp.user = user
                emp.save(update_fields=['user'])

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({'detail': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class PasswordChangeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.validated_data['old_password']):
            return Response({'old_password': ['Incorrect current password.']}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'detail': 'Password updated successfully.'}, status=status.HTTP_200_OK)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('first_name', 'last_name')
    permission_classes = [IsHROrAdmin]
    filterset_fields = ['role', 'is_active']
    search_fields = ['email', 'first_name', 'last_name', 'username']

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        return UserSerializer
