from datetime import datetime, time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce, TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.beats.models import Beat, Order
from apps.common.validators import to_bool

from .serializers import (
    AdminUserSerializer,
    AdminUserUpdateSerializer,
    BeatModerationUpdateSerializer,
    ModerationBeatSerializer,
)

User = get_user_model()


def _date_range_from_request(request, default_days: int = 30):
    start_date_str = request.query_params.get("start_date")
    end_date_str = request.query_params.get("end_date")

    end_date = parse_date(end_date_str) if end_date_str else timezone.localdate()
    start_date = parse_date(start_date_str) if start_date_str else None

    if not end_date:
        end_date = timezone.localdate()

    if not start_date:
        start_date = end_date - timedelta(days=default_days)

    if start_date > end_date:
        start_date, end_date = end_date, start_date

    start_dt = timezone.make_aware(datetime.combine(start_date, time.min))
    end_dt = timezone.make_aware(datetime.combine(end_date, time.max))
    return start_dt, end_dt, start_date.isoformat(), end_date.isoformat()


class AdminOverviewView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        paid_orders = Order.objects.filter(status=Order.Status.PAID)
        now = timezone.now()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        total_revenue = paid_orders.aggregate(
            total=Coalesce(Sum("amount"), Decimal("0.00"))
        )["total"]
        month_revenue = paid_orders.filter(paid_at__gte=month_start).aggregate(
            total=Coalesce(Sum("amount"), Decimal("0.00"))
        )["total"]

        data = {
            "users_total": User.objects.count(),
            "users_active": User.objects.filter(is_active=True).count(),
            "beats_total": Beat.objects.count(),
            "beats_published": Beat.objects.filter(is_published=True).count(),
            "beats_pending": Beat.objects.filter(is_published=False).count(),
            "orders_paid": paid_orders.count(),
            "orders_pending": Order.objects.filter(status=Order.Status.PENDING).count(),
            "revenue_total": str(total_revenue),
            "revenue_month": str(month_revenue),
        }
        return Response(data)


class AdminUsersView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        role = request.query_params.get("role", "").strip()
        is_active = to_bool(request.query_params.get("is_active"))
        limit = int(request.query_params.get("limit", 100))

        queryset = User.objects.all().annotate(
            beats_count=Count("beats", distinct=True),
            total_sales=Coalesce(
                Sum(
                    "sales__amount",
                    filter=Q(sales__status=Order.Status.PAID),
                ),
                Decimal("0.00"),
            ),
        )

        if q:
            queryset = queryset.filter(
                Q(username__icontains=q)
                | Q(email__icontains=q)
            )
        if role:
            queryset = queryset.filter(role=role)
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)

        users = queryset.order_by("-date_joined")[: max(1, min(limit, 500))]
        return Response(AdminUserSerializer(users, many=True).data)


class AdminUserDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, user_id: int):
        user = get_object_or_404(User, id=user_id)
        serializer = AdminUserUpdateSerializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(AdminUserSerializer(user).data)


class AdminBeatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        published = to_bool(request.query_params.get("published"))
        owner_id = request.query_params.get("owner_id")
        limit = int(request.query_params.get("limit", 100))

        queryset = Beat.objects.select_related("owner").annotate(
            orders_count=Count("orders", filter=Q(orders__status=Order.Status.PAID), distinct=True),
            paid_sales=Coalesce(
                Sum("orders__amount", filter=Q(orders__status=Order.Status.PAID)),
                Decimal("0.00"),
            ),
        )

        if q:
            queryset = queryset.filter(Q(title__icontains=q) | Q(genre__icontains=q))
        if published is not None:
            queryset = queryset.filter(is_published=published)
        if owner_id and owner_id.isdigit():
            queryset = queryset.filter(owner_id=int(owner_id))

        beats = queryset.order_by("-created_at")[: max(1, min(limit, 500))]
        return Response(ModerationBeatSerializer(beats, many=True).data)


class AdminBeatModerationView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, beat_id: int):
        beat = get_object_or_404(Beat, id=beat_id)
        serializer = BeatModerationUpdateSerializer(beat, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ModerationBeatSerializer(beat).data)


class AdminRevenueSeriesView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        start_dt, end_dt, start_date_str, end_date_str = _date_range_from_request(request, default_days=30)
        rows = (
            Order.objects.filter(status=Order.Status.PAID, paid_at__gte=start_dt, paid_at__lte=end_dt)
            .annotate(day=TruncDate("paid_at"))
            .values("day")
            .annotate(
                revenue=Coalesce(Sum("amount"), Decimal("0.00")),
                orders=Count("id"),
            )
            .order_by("day")
        )

        return Response({
            "start_date": start_date_str,
            "end_date": end_date_str,
            "series": [
                {
                    "day": row["day"].isoformat(),
                    "revenue": float(row["revenue"]),
                    "orders": row["orders"],
                }
                for row in rows
            ],
        })


class AdminTopUsersReportView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        limit = int(request.query_params.get("limit", 10))
        limit = max(1, min(limit, 100))
        start_dt, end_dt, start_date_str, end_date_str = _date_range_from_request(request, default_days=30)

        top_users = (
            User.objects.annotate(
                sales=Coalesce(
                    Sum(
                        "sales__amount",
                        filter=Q(
                            sales__status=Order.Status.PAID,
                            sales__paid_at__gte=start_dt,
                            sales__paid_at__lte=end_dt,
                        ),
                    ),
                    Decimal("0.00"),
                ),
                sales_count=Count(
                    "sales",
                    filter=Q(
                        sales__status=Order.Status.PAID,
                        sales__paid_at__gte=start_dt,
                        sales__paid_at__lte=end_dt,
                    ),
                ),
                beats_count=Count("beats", distinct=True),
            )
            .order_by("-sales")[:limit]
        )

        return Response({
            "start_date": start_date_str,
            "end_date": end_date_str,
            "results": [
                {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "sales": float(user.sales),
                    "sales_count": user.sales_count,
                    "beats_count": user.beats_count,
                }
                for user in top_users
            ],
        })


class AdminTopBeatsReportView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        limit = int(request.query_params.get("limit", 10))
        limit = max(1, min(limit, 100))
        start_dt, end_dt, start_date_str, end_date_str = _date_range_from_request(request, default_days=30)

        top_beats = (
            Beat.objects.select_related("owner")
            .annotate(
                sales=Coalesce(
                    Sum(
                        "orders__amount",
                        filter=Q(
                            orders__status=Order.Status.PAID,
                            orders__paid_at__gte=start_dt,
                            orders__paid_at__lte=end_dt,
                        ),
                    ),
                    Decimal("0.00"),
                ),
                sales_count=Count(
                    "orders",
                    filter=Q(
                        orders__status=Order.Status.PAID,
                        orders__paid_at__gte=start_dt,
                        orders__paid_at__lte=end_dt,
                    ),
                ),
            )
            .order_by("-sales")[:limit]
        )

        return Response({
            "start_date": start_date_str,
            "end_date": end_date_str,
            "results": [
                {
                    "id": beat.id,
                    "title": beat.title,
                    "owner_id": beat.owner_id,
                    "owner_username": beat.owner.username,
                    "genre": beat.genre,
                    "is_published": beat.is_published,
                    "sales": float(beat.sales),
                    "sales_count": beat.sales_count,
                }
                for beat in top_beats
            ],
        })
