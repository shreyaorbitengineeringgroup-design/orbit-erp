# Orbit Workforce – PBVP & Timesheet Management System

Enterprise SaaS application featuring two strictly independent modules sharing authentication and employee records:

1. **PBVP (Performance Based Variable Project)** — Project management, measurable performance targets, configurable KPIs (100% weightage validation), evaluations, proportional & slab-based variable incentive calculations, multi-stage approvals (`Draft → Manager Evaluation → HR Review → Final Approval → Payout Record`), and payout records.
2. **Timesheet Management** — Daily time logging with auto-calculated working hours, weekly/monthly summaries, independent approval workflow (`Draft → Submitted → Manager Review → Approved / Rejected`), locked approved records, and CSV/Excel/PDF exports. Timesheet hours never automatically influence PBVP scores or incentives.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, TanStack Query
- **Backend**: Python, Django, Django REST Framework, SimpleJWT, drf-spectacular (Swagger/OpenAPI)
- **Database**: PostgreSQL

## Backend Setup

```powershell
cd backend
.\.venv\Scripts\activate
copy .env.example .env
# Edit .env with your PostgreSQL credentials (DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT)
python manage.py migrate
python manage.py seed_orbit
python manage.py runserver
```

API Documentation (Swagger UI): `http://127.0.0.1:8000/api/docs/`

## Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Demo Users (`OrbitPassword123!`)

| Role | Email | Password |
| :--- | :--- | :--- |
| Super Admin | `admin@orbitworkforce.com` | `OrbitPassword123!` |
| HR | `hr@orbitworkforce.com` | `OrbitPassword123!` |
| Manager | `manager@orbitworkforce.com` | `OrbitPassword123!` |
| Employee | `employee@orbitworkforce.com` | `OrbitPassword123!` |
