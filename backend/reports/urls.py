from django.urls import path
from .views import DashboardView, PBVPReportView, TimesheetReportView

urlpatterns = [
    path('dashboard/', DashboardView.as_view(), name='reports-dashboard'),
    path('pbvp/', PBVPReportView.as_view(), name='reports-pbvp'),
    path('timesheets/', TimesheetReportView.as_view(), name='reports-timesheets'),
]
