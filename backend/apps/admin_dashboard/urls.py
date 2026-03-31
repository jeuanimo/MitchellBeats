from django.urls import path

from .views import (
    AdminBeatModerationView,
    AdminBeatsView,
    AdminOverviewView,
    AdminRevenueSeriesView,
    AdminTopBeatsReportView,
    AdminTopUsersReportView,
    AdminUserDetailView,
    AdminUsersView,
)

urlpatterns = [
    path("overview/", AdminOverviewView.as_view(), name="admin-overview"),
    path("users/", AdminUsersView.as_view(), name="admin-users"),
    path("users/<int:user_id>/", AdminUserDetailView.as_view(), name="admin-user-detail"),
    path("beats/", AdminBeatsView.as_view(), name="admin-beats"),
    path("beats/<int:beat_id>/moderate/", AdminBeatModerationView.as_view(), name="admin-beat-moderate"),
    path("revenue/", AdminRevenueSeriesView.as_view(), name="admin-revenue"),
    path("reports/top-users/", AdminTopUsersReportView.as_view(), name="admin-top-users"),
    path("reports/top-beats/", AdminTopBeatsReportView.as_view(), name="admin-top-beats"),
]
