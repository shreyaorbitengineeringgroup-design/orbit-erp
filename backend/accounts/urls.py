from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import AcceptInviteView, EmployeeSignUpView, LogoutView, MeView, OrbitTokenObtainPairView, PasswordChangeView, UserViewSet

router = DefaultRouter()
router.register('users', UserViewSet, basename='user')

urlpatterns = [
    path('login/', OrbitTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('signup/', EmployeeSignUpView.as_view(), name='auth_signup'),
    path('accept-invite/', AcceptInviteView.as_view(), name='auth_accept_invite'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', LogoutView.as_view(), name='auth_logout'),
    path('me/', MeView.as_view(), name='auth_me'),
    path('password-change/', PasswordChangeView.as_view(), name='auth_password_change'),
    path('', include(router.urls)),
]
