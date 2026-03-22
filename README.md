# Mitchell Beats

Monorepo scaffold for the Mitchell Beats SaaS platform.

## Stack

- Backend: Django + DRF
- Frontend: Next.js
- Infra: Terraform (AWS placeholders)

## Structure

- `backend/` — Django starter with a simple health endpoint
- `frontend/` — Next.js starter page
- `infra/terraform/` — Terraform placeholder notes
- `docs/` — documentation space

## Quick start

### Backend

1. Create a virtual environment.
2. Install dependencies from `backend/requirements.txt`.
3. Run `python manage.py migrate`.
4. Run `python manage.py runserver`.

### Frontend

1. Install dependencies in `frontend/`.
2. Run `npm run dev`.

### Infra

Add Terraform modules and environment-specific configuration under `infra/terraform/`.
