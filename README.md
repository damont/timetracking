# Time Tracker

A simple personal time tracker. View your week (Sunday → Saturday), add time in
30-minute blocks with a date picker, title, and brief description, browse back
through history week by week, and delete entries.

Built with FastAPI + MongoDB (Beanie) on the backend and React 19 + TypeScript +
Tailwind on the frontend, following the standard newbuild phases.

## Stack

| Layer | Tech |
|-------|------|
| Backend | FastAPI, Beanie (MongoDB), JWT + Argon2 auth |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Containers | Docker multi-stage + Compose, nginx |

Ports: **API 8025**, **frontend 8102**.

## Local development (no Docker)

Requires MongoDB running on `localhost:27017`.

```bash
# Backend
uv sync
uv run uvicorn api.main:app --reload --port 8025

# Frontend (separate terminal)
cd frontend
npm install
npm run dev          # http://localhost:8102 (proxies /api to :8025)
```

Copy `.env.example` to `.env` and adjust as needed. In dev, password-reset links
are logged to the API console instead of emailed (no SMTP required).

## Tests

```bash
uv run pytest                 # backend (21 tests)
cd frontend && npm test       # frontend (14 tests)
```

## Docker (full stack)

```bash
docker compose up --build -d  # http://localhost:8102
```

The API container reaches MongoDB on the host via `host.docker.internal`.
Set a strong `JWT_SECRET` (and `SMTP_*` for real reset emails) in the
environment before deploying.

## Data model

See `database-design.drawio`. Core collection: `time_entries`
(`user_id`, `date` `YYYY-MM-DD`, `start_minutes` and `duration_minutes` as
multiples of 30, `title`, `description`). Weeks run **Sunday → Saturday**;
entries may overlap.

## API

| Method | Path | Notes |
|--------|------|-------|
| POST | `/api/auth/register` · `/login` · `/forgot-password` · `/reset-password` | |
| GET | `/api/auth/me` | current user |
| GET | `/api/time-entries/?start=YYYY-MM-DD&end=YYYY-MM-DD` | list (range = weekly view & history) |
| POST | `/api/time-entries/` | create |
| GET·PUT·DELETE | `/api/time-entries/{id}` | per-entry; owner-scoped |
