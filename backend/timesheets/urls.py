from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import TimesheetEntryViewSet

router = DefaultRouter()
router.register('entries', TimesheetEntryViewSet, basename='timesheet-entry')

urlpatterns = [
    path('', include(router.urls)),
]
