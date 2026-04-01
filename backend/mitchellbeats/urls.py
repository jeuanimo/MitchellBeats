from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", include("apps.health.urls")),
    path("api/", include("apps.users.urls")),
    path("api/", include("apps.beats.urls")),
    path("api/daw/", include("apps.daw_projects.urls")),
    path("api/admin-dashboard/", include("apps.admin_dashboard.urls")),
    path("api/mobile/v1/", include("apps.mobile.urls")),
    path("api/mvp/accounts/", include("apps.accounts.urls")),
    path("api/mvp/catalog/", include("apps.catalog.urls")),
    path("api/mvp/licenses/", include("apps.licenses.urls")),
    path("api/mvp/orders/", include("apps.orders.urls")),
    path("api/auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]
