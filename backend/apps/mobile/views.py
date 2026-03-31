"""Mobile API views."""

from django.db.models import Count, Q
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response

from apps.beats.models import Beat, Like, Message, Notification, Order
from apps.users.models import Follow, User

from .pagination import MobileCursorPagination, MobilePagePagination
from .permissions import IsMobileUser
from .serializers import (
    CompactBeatSerializer,
    CompactUserSerializer,
    CreateBeatSerializer,
    ExpandedBeatSerializer,
    ExpandedUserSerializer,
    MessageSerializer,
    MessageThreadSerializer,
    NotificationSerializer,
    OrderSerializer,
)


class MobileBeatsViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class = MobileCursorPagination

    def get_queryset(self):
        queryset = Beat.objects.filter(is_published=True).select_related('owner', 'owner__profile').annotate(
            likes_count=Count('likes')
        ).order_by('-created_at')

        genre = self.request.query_params.get('genre')
        if genre:
            queryset = queryset.filter(genre=genre)

        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(title__icontains=search)

        musical_key = self.request.query_params.get('musical_key')
        if musical_key:
            queryset = queryset.filter(musical_key__iexact=musical_key)

        bpm_min = self.request.query_params.get('bpm_min')
        bpm_max = self.request.query_params.get('bpm_max')
        if bpm_min:
            queryset = queryset.filter(bpm__gte=int(bpm_min))
        if bpm_max:
            queryset = queryset.filter(bpm__lte=int(bpm_max))

        return queryset

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ExpandedBeatSerializer
        if self.action == 'create':
            return CreateBeatSerializer
        return CompactBeatSerializer

    def list(self, request: Request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(queryset, request, self)
        serializer = self.get_serializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    def retrieve(self, request: Request, *args, **kwargs):
        serializer = self.get_serializer(self.get_object(), context={'request': request})
        return Response(serializer.data)

    def create(self, request: Request, *args, **kwargs):
        if not request.user.is_authenticated:
            return Response(
                {'detail': 'Authentication required to upload beats'},
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        beat = serializer.save(owner=request.user)
        response_serializer = ExpandedBeatSerializer(beat, context={'request': request})
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post', 'delete'], permission_classes=[IsMobileUser])
    def like(self, request: Request, pk=None):
        beat = self.get_object()

        if request.method == 'POST':
            _, created = Like.objects.get_or_create(user=request.user, beat=beat)
            if created:
                return Response({'liked': True}, status=status.HTTP_201_CREATED)
            return Response({'liked': True}, status=status.HTTP_200_OK)

        Like.objects.filter(user=request.user, beat=beat).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    
    @action(detail=True, methods=['get'], permission_classes=[IsMobileUser])
    def download(self, request: Request, pk=None):
        beat = self.get_object()

        if not beat.file:
            return Response(
                {'detail': 'Beat file not available'},
                status=status.HTTP_404_NOT_FOUND
            )

        if beat.owner != request.user:
            order_id = request.query_params.get('order')
            if order_id:
                try:
                    Order.objects.get(id=order_id, buyer=request.user, beat=beat, status=Order.Status.PAID)
                except Order.DoesNotExist:
                    return Response(
                        {'detail': 'Not authorized to download this beat'},
                        status=status.HTTP_403_FORBIDDEN
                    )
            else:
                return Response(
                    {'detail': 'Not authorized to download this beat'},
                    status=status.HTTP_403_FORBIDDEN
                )

        try:
            file_size = beat.file.size
        except Exception:
            return Response(
                {'detail': 'Beat file not accessible'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        range_header = request.META.get('HTTP_RANGE')
        if range_header:
            try:
                range_value = range_header.split('=')[1]
                start, end = range_value.split('-')
                start = int(start) if start else 0
                end = int(end) if end else file_size - 1
            except Exception:
                return Response(
                    {'detail': 'Invalid range header'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            response = FileResponse(beat.file.open('rb'), status=status.HTTP_206_PARTIAL_CONTENT)
            response['Content-Range'] = f'bytes {start}-{end}/{file_size}'
            response['Content-Length'] = end - start + 1
        else:
            response = FileResponse(beat.file.open('rb'))
            response['Content-Length'] = file_size

        response['Content-Type'] = 'audio/mpeg'
        response['Content-Disposition'] = f'attachment; filename="{beat.title}.mp3"'
        response['Accept-Ranges'] = 'bytes'
        response['Cache-Control'] = 'public, max-age=3600'
        
        return response


class MobileUsersViewSet(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['get'], permission_classes=[IsMobileUser])
    def me(self, request: Request):
        serializer = ExpandedUserSerializer(request.user, context={'request': request})
        return Response(serializer.data)

    def retrieve(self, request: Request, pk=None):
        user = get_object_or_404(User, pk=pk)
        serializer = ExpandedUserSerializer(user, context={'request': request})
        return Response(serializer.data)

    def list(self, request: Request):
        search = request.query_params.get('search')
        if search:
            users = User.objects.filter(username__icontains=search).order_by('username')[:20]
            serializer = CompactUserSerializer(users, many=True, context={'request': request})
            return Response({'data': serializer.data})

        return Response({'data': []})

    @action(detail=True, methods=['get'])
    def beats(self, request: Request, pk=None):
        user = get_object_or_404(User, pk=pk)
        beats = user.beats.filter(is_published=True).annotate(likes_count=Count('likes')).order_by('-created_at')
        serializer = CompactBeatSerializer(beats, many=True, context={'request': request})
        return Response({'data': serializer.data})

    @action(detail=True, methods=['post', 'delete'], permission_classes=[IsMobileUser])
    def follow(self, request: Request, pk=None):
        user_to_follow = get_object_or_404(User, pk=pk)

        if user_to_follow == request.user:
            return Response(
                {'detail': 'Cannot follow yourself'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if request.method == 'POST':
            _, created = Follow.objects.get_or_create(follower=request.user, following=user_to_follow)
            return Response(
                {'following': True, 'followers_count': user_to_follow.follower_relationships.count()},
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
            )

        Follow.objects.filter(follower=request.user, following=user_to_follow).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MobileOrdersViewSet(viewsets.ViewSet):
    permission_classes = [IsMobileUser]
    pagination_class = MobilePagePagination

    def list(self, request: Request):
        orders = Order.objects.filter(Q(buyer=request.user) | Q(seller=request.user)).select_related(
            'buyer', 'seller', 'beat', 'beat__owner', 'license'
        ).order_by('-created_at')

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(orders, request, self)
        serializer = OrderSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    def retrieve(self, request: Request, pk=None):
        order = get_object_or_404(Order, pk=pk)
        if request.user not in (order.buyer, order.seller):
            return Response({'detail': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)

        serializer = OrderSerializer(order, context={'request': request})
        return Response(serializer.data)

    def create(self, request: Request):
        beat_id = request.data.get('beat_id')
        license_id = request.data.get('license_id')

        beat = get_object_or_404(Beat, id=beat_id, is_published=True)
        license_obj = get_object_or_404(beat.licenses, id=license_id)

        if beat.owner == request.user:
            return Response({'detail': 'You cannot purchase your own beat'}, status=status.HTTP_400_BAD_REQUEST)

        existing = Order.objects.filter(
            buyer=request.user,
            beat=beat,
            license=license_obj,
            status=Order.Status.PAID,
        ).first()
        if existing:
            return Response(
                {'detail': 'You already own this license', 'order_id': existing.id},
                status=status.HTTP_400_BAD_REQUEST
            )

        order = Order.objects.create(
            buyer=request.user,
            seller=beat.owner,
            beat=beat,
            license=license_obj,
            amount=license_obj.price,
            currency='usd',
            status=Order.Status.PENDING,
        )

        serializer = OrderSerializer(order, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MobileMessagesViewSet(viewsets.ViewSet):
    permission_classes = [IsMobileUser]

    def list(self, request: Request):
        messages = Message.objects.select_related('sender', 'recipient', 'sender__profile', 'recipient__profile').filter(
            Q(sender=request.user) | Q(recipient=request.user)
        ).order_by('-created_at')

        threads_by_user = {}
        for message in messages:
            other_user = message.recipient if message.sender == request.user else message.sender
            if other_user.id not in threads_by_user:
                threads_by_user[other_user.id] = message

        serializer = MessageThreadSerializer(list(threads_by_user.values()), many=True, context={'request': request})
        return Response({'data': serializer.data})

    def retrieve(self, request: Request, pk=None):
        other_user = get_object_or_404(User, id=pk)

        messages = Message.objects.select_related('sender', 'recipient', 'sender__profile', 'recipient__profile').filter(
            Q(sender=request.user, recipient=other_user) |
            Q(sender=other_user, recipient=request.user)
        ).order_by('-created_at')

        Message.objects.filter(recipient=request.user, sender=other_user, is_read=False).update(is_read=True)

        serializer = MessageSerializer(messages, many=True, context={'request': request})
        return Response({'data': serializer.data, 'other_user': CompactUserSerializer(other_user, context={'request': request}).data})

    @action(detail=True, methods=['post'], permission_classes=[IsMobileUser])
    def send(self, request: Request, pk=None):
        other_user = get_object_or_404(User, id=pk)

        content = request.data.get('content')
        if not content:
            return Response({'detail': 'Content required'}, status=status.HTTP_400_BAD_REQUEST)

        message = Message.objects.create(
            sender=request.user,
            recipient=other_user,
            content=content
        )

        Notification.objects.create(
            user=other_user,
            actor=request.user,
            kind=Notification.Kind.MESSAGE,
            message='New message received',
        )

        serializer = MessageSerializer(message, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MobileNotificationsViewSet(viewsets.ViewSet):
    permission_classes = [IsMobileUser]
    pagination_class = MobileCursorPagination

    def list(self, request: Request):
        notifications = Notification.objects.select_related('actor', 'actor__profile').filter(user=request.user).order_by('-created_at')

        paginator = self.pagination_class()
        page = paginator.paginate_queryset(notifications, request, self)
        serializer = NotificationSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    @action(detail=False, methods=['get'], permission_classes=[IsMobileUser])
    def unread_count(self, request: Request):
        count = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': count})

    @action(detail=True, methods=['post'], permission_classes=[IsMobileUser])
    def read(self, request: Request, pk=None):
        notification = get_object_or_404(Notification, id=pk, user=request.user)
        notification.is_read = True
        notification.save(update_fields=['is_read'])

        serializer = NotificationSerializer(notification, context={'request': request})
        return Response(serializer.data)
