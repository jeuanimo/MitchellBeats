"""Mobile API pagination helpers."""

import base64
from typing import Optional

from rest_framework.pagination import BasePagination
from rest_framework.response import Response


class MobileCursorPagination(BasePagination):
    """Simple cursor-like pagination using a base64 encoded offset."""

    page_size = 20
    page_size_query_param = "limit"
    max_page_size = 100
    cursor_query_param = "cursor"

    def get_page_size(self, request):
        try:
            requested = int(request.query_params.get(self.page_size_query_param, self.page_size))
        except (TypeError, ValueError):
            requested = self.page_size
        return max(1, min(requested, self.max_page_size))

    def paginate_queryset(self, queryset, request, view=None):
        self.request = request
        self.count = queryset.count()
        self.page_size = self.get_page_size(request)

        cursor = request.query_params.get(self.cursor_query_param)
        if cursor:
            try:
                self.offset = int(base64.b64decode(cursor).decode())
            except (TypeError, ValueError):
                self.offset = 0
        else:
            self.offset = 0

        return list(queryset[self.offset : self.offset + self.page_size])

    def get_next_cursor(self) -> Optional[str]:
        next_offset = self.offset + self.page_size
        if next_offset >= self.count:
            return None
        return base64.b64encode(str(next_offset).encode()).decode()

    def get_paginated_response(self, data):
        next_cursor = self.get_next_cursor()
        return Response(
            {
                "data": data,
                "meta": {
                    "cursor": next_cursor,
                    "next_cursor": next_cursor,
                    "has_next": next_cursor is not None,
                    "limit": self.page_size,
                    "total": self.count,
                },
            }
        )


class MobilePagePagination(BasePagination):
    """Page-based pagination for finite lists such as orders."""

    page_size = 20
    page_size_query_param = "limit"
    max_page_size = 100

    def get_page_size(self, request):
        try:
            requested = int(request.query_params.get(self.page_size_query_param, self.page_size))
        except (TypeError, ValueError):
            requested = self.page_size
        return max(1, min(requested, self.max_page_size))

    def paginate_queryset(self, queryset, request, view=None):
        self.request = request
        self.count = queryset.count()
        self.page_size = self.get_page_size(request)
        try:
            self.page_num = int(request.query_params.get("page", 1))
        except (TypeError, ValueError):
            self.page_num = 1
        self.page_num = max(self.page_num, 1)

        offset = (self.page_num - 1) * self.page_size
        return list(queryset[offset : offset + self.page_size])

    def get_paginated_response(self, data):
        total_pages = (self.count + self.page_size - 1) // self.page_size if self.page_size else 1
        return Response(
            {
                "data": data,
                "meta": {
                    "page": self.page_num,
                    "has_next": self.page_num < total_pages,
                    "total_pages": total_pages,
                    "limit": self.page_size,
                    "total": self.count,
                },
            }
        )
