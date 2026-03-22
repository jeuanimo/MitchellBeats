# AI Instructions for Mitchell Beats

## Project Overview

**Mitchell Beats** is a Django + Next.js monorepo for a music production SaaS platform. It uses Django REST Framework with modern frontend tooling, environment-based configuration, and infrastructure-as-code via Terraform.

**Key Stack:**
- **Backend:** Django 4.2+ with DRF, Channels, Celery, JWT auth
- **Frontend:** Next.js 14, TypeScript, React 18
- **Infrastructure:** Terraform (AWS)
- **API Docs:** drf-spectacular (OpenAPI/Swagger)

## Architecture & Core Patterns

### Backend Structure

**Location:** `backend/`

The Django project follows a modular app architecture:
- `mitchellbeats/` — Core Django config (settings, URLs, ASGI/WSGI)
- `apps/health/` — Example app demonstrating APIView pattern
- Health endpoint: `GET /api/health/` (no auth required)

**Key Features Already Configured:**
- CORS enabled for `http://localhost:3000` (frontend dev)
- DRF with spectacular for auto-generated API docs at `/api/docs/`
- Static files via WhiteNoise (STATIC_ROOT at `backend/staticfiles/`)
- SQLite by default; environment-configurable to PostgreSQL
- Environment variables via `.env` file using `django-environ`

**Installed Apps for Production Features:**
- `channels` + `channels-redis` — WebSocket support
- `celery` + `redis` — Async task queue
- `stripe` — Payment processing
- `django-storages` + `boto3` — S3 file storage
- `sentry-sdk` — Error tracking
- `djangorestframework-simplejwt` — JWT authentication
- `drf-spectacular` — OpenAPI schema generation

### Frontend Structure

**Location:** `frontend/`

Standard Next.js 14 with strict TypeScript:
- Pages-based routing in `pages/`
- `_app.tsx` — Root app component
- No API client configured yet; add based on backend API contract
- Environment: Node scripts available (`dev`, `build`, `start`)

## Critical Workflows

### Starting Development

**Via VS Code Tasks** (recommended):
1. Run task **"Install backend dependencies"** (`Cmd+Shift+P` → "Tasks: Run Task")
2. Run task **"Install frontend dependencies"**
3. Run task **"Run Django migrations"**
4. Run task **"Start Django dev server"** (background)
5. Run task **"Start Next.js dev server"** (background)
6. **API Docs:** `http://localhost:8000/api/docs/` | **Frontend:** `http://localhost:3000`

**Via Terminal** (manual):
- Backend: `python3 backend/manage.py runserver` (runs on `:8000`)
- Frontend: `npm --prefix frontend run dev` (runs on `:3000`)

**Pre-flight Setup:**
- Copy `.env` from `.env.example` and set `SECRET_KEY`, `DEBUG=True`, `CORS_ALLOWED_ORIGINS=["http://localhost:3000"]`
- Ensure Python 3.10+ and Node 16+ installed

### Database Migrations

```bash
python3 backend/manage.py makemigrations
python3 backend/manage.py migrate
```

Migrations tracked in `apps/<app_name>/migrations/`. Always commit migrations.

### Adding New Django Apps

1. Create `backend/apps/<app_name>/` with `__init__.py`, `apps.py`, `views.py`, `urls.py`, `models.py`
2. Register in `INSTALLED_APPS` in `settings.py`
3. Create migrations: `python3 backend/manage.py makemigrations <app_name>`
4. Wire URLs into `backend/mitchellbeats/urls.py`

**Pattern:** Use APIView or ViewSet from DRF with `rest_framework` decorators for automatic schema generation.

### Adding Frontend Pages

Create `.tsx` files in `frontend/pages/` following Next.js conventions. Example:

```tsx
export default function Page() {
  return <h1>My Page</h1>;
}
```

## Environment & Dependencies

### Backend
- **Requirements:** `backend/requirements.txt`
- **Config:** `backend/mitchellbeats/settings.py` reads from `.env`
- **Virtual Env:** Required (use `.venv/`)

### Frontend
- **Dependencies:** `frontend/package.json`
- **TypeScript:** Strict mode enforced in `tsconfig.json`

### Environment Variables (Example `.env`)
```
DEBUG=True
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000
DATABASE_URL=sqlite:///db.sqlite3  # or postgres://...
```

## API Design Conventions

- **Endpoint Pattern:** `/api/<app_name>/<resource>/`
- **Authentication:** JWT via `djangorestframework-simplejwt` (to be integrated)
- **Response Format:** DRF standard (auto-configured with drf-spectacular)
- **Docs Generation:** Automatic via drf-spectacular; decorate views with `@extend_schema()` for clarity

**Example:**
```python
from rest_framework.views import APIView
from rest_framework.response import Response

class MyResourceView(APIView):
    permission_classes = []  # Or add auth as needed
    
    def get(self, request):
        return Response({"data": "..."})
```

## Key Integration Points

1. **Frontend ↔ Backend:** Frontend should call `http://localhost:8000/api/*` in dev; production domain in `.env`
2. **WebSockets:** Channels configured; use for real-time features (define routing in ASGI)
3. **Async Tasks:** Celery + Redis; define tasks in app `tasks.py`, call with `.delay()`
4. **File Storage:** boto3/django-storages; configure S3 credentials via environment
5. **Payments:** Stripe SDK installed; webhook handlers in dedicated app recommended

## Development Standards

- **Backend:** DRF APIView/ViewSet pattern; one responsibility per view
- **Frontend:** Functional components, hooks; TypeScript strict mode
- **Migrations:** Always create and commit; never manually modify databases
- **Code Organization:** One feature = one Django app under `apps/`
- **Testing:** Not yet scaffolded; add `pytest-django` + `pytest` when needed

## Common Commands

| Task | Command |
|------|---------|
| Install backend deps | `python3 -m pip install -r backend/requirements.txt` |
| Install frontend deps | `npm --prefix frontend install` |
| Run migrations | `python3 backend/manage.py migrate` |
| Create superuser | `python3 backend/manage.py createsuperuser` |
| Access Django admin | `http://localhost:8000/admin/` |
| View API schema | `http://localhost:8000/api/docs/` |
| Build frontend | `npm --prefix frontend run build` |

## Terraform / Infrastructure

**Location:** `infra/terraform/`

Currently placeholder notes; will define AWS resources (likely: RDS, S3, Lambda/Fargate for backend, CloudFront for frontend). Environment-specific configs recommended (dev/staging/prod).

---

**Last Updated:** March 2026 | **Version:** 0.1.0
