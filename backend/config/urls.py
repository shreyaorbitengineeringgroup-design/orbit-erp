from pathlib import Path
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import FileResponse, Http404
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

FRONTEND_DIST = Path(settings.BASE_DIR).parent / 'frontend' / 'dist'


def serve_spa(request):
    index_file = FRONTEND_DIST / 'index.html'
    if not index_file.exists():
        raise Http404('Frontend build not found. Run npm run build in frontend/.')
    return FileResponse(open(index_file, 'rb'), content_type='text/html')


urlpatterns = [
    path('admin/', admin.site.urls),
    # OpenAPI / Swagger
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    # Modular APIs
    path('api/auth/', include('accounts.urls')),
    path('api/departments/', include('departments.urls')),
    path('api/employees/', include('employees.urls')),
    path('api/projects/', include('projects.urls')),
    path('api/pbvp/', include('pbvp.urls')),
    path('api/timesheets/', include('timesheets.urls')),
    path('api/approvals/', include('approvals.urls')),
    path('api/reports/', include('reports.urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/audit-logs/', include('audit_logs.urls')),
    # Serve built React frontend assets & SPA fallback
    re_path(r'^assets/(?P<path>.*)$', serve, {'document_root': FRONTEND_DIST / 'assets'}),
    path('logo.png', serve, {'document_root': FRONTEND_DIST, 'path': 'logo.png'}),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT) + [
    re_path(r'^(?!api/|admin/|media/|assets/).*$', serve_spa),
]
