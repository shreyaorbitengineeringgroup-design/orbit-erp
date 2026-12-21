from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import PBVPApprovalRequestViewSet

router = DefaultRouter()
router.register('pbvp', PBVPApprovalRequestViewSet, basename='pbvp-approval')

urlpatterns = [
    path('', include(router.urls)),
]
