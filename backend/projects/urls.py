from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import ProjectAssignmentViewSet, ProjectViewSet

router = DefaultRouter()
router.register('assignments', ProjectAssignmentViewSet, basename='project-assignment')
router.register('', ProjectViewSet, basename='project')

urlpatterns = [
    path('', include(router.urls)),
]
