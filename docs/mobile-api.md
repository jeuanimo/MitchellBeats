# Mobile API

Base path: `/api/mobile/v1/`

Authentication: JWT bearer token via `Authorization: Bearer <access_token>`.

## Response shapes

Cursor endpoints:

```json
{
  "data": [],
  "meta": {
    "cursor": "MjA=",
    "next_cursor": "MjA=",
    "has_next": true,
    "limit": 20,
    "total": 125
  }
}
```

Page endpoints:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "has_next": true,
    "total_pages": 4,
    "limit": 20,
    "total": 72
  }
}
```

## Beats

### List beats
`GET /api/mobile/v1/beats/?cursor=&limit=&genre=&search=&musical_key=&bpm_min=&bpm_max=`

### Beat detail
`GET /api/mobile/v1/beats/{id}/`

### Create beat
`POST /api/mobile/v1/beats/`

Multipart form fields:
- `title`
- `bpm`
- `musical_key`
- `genre`
- `price`
- `file`
- `cover_art` (optional)
- `is_published`

### Like / unlike
- `POST /api/mobile/v1/beats/{id}/like/`
- `DELETE /api/mobile/v1/beats/{id}/like/`

### Download purchased beat
`GET /api/mobile/v1/beats/{id}/download/?order={order_id}`

Supports `Range` requests for streaming / resumable downloads.

## Users

### Current user
`GET /api/mobile/v1/users/me/`

### User detail
`GET /api/mobile/v1/users/{id}/`

### Search users
`GET /api/mobile/v1/users/?search=producer`

### User beats
`GET /api/mobile/v1/users/{id}/beats/`

### Follow / unfollow
- `POST /api/mobile/v1/users/{id}/follow/`
- `DELETE /api/mobile/v1/users/{id}/follow/`

## Orders

### List orders
`GET /api/mobile/v1/orders/?page=1&limit=20`

Returns orders where the authenticated user is buyer or seller.

### Order detail
`GET /api/mobile/v1/orders/{id}/`

### Create order
`POST /api/mobile/v1/orders/`

```json
{
  "beat_id": 12,
  "license_id": 8
}
```

## Messages

### Thread list
`GET /api/mobile/v1/messages/`

### Thread detail
`GET /api/mobile/v1/messages/{user_id}/`

### Send message
`POST /api/mobile/v1/messages/{user_id}/send/`

```json
{
  "content": "Yo, I want to license this beat."
}
```

## Notifications

### List notifications
`GET /api/mobile/v1/notifications/?cursor=&limit=`

### Unread count
`GET /api/mobile/v1/notifications/unread_count/`

### Mark read
`POST /api/mobile/v1/notifications/{id}/read/`

## Example auth flow

1. `POST /api/auth/token/`
2. Store `access` and `refresh`
3. Send `Authorization: Bearer <access>` on protected requests
4. Refresh with `POST /api/auth/token/refresh/`

## Notes

- Cursor pagination is used for feeds and notifications.
- Page pagination is used for orders.
- Beat downloads require ownership or a paid order.
- Mobile serializers are intentionally compact to reduce payload size.
