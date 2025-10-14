# Saku Grocery Management System

Monorepo with `backend` (Express + MySQL) and `frontend` (React + Vite + Tailwind).

## Backend
- Node 20, Express, MySQL via `mysql2`
- Routes: auth, products, orders, payments (mocked M-Pesa), feedback, admin, uploads (S3)
- Run:
  1. Copy `.env.example` to `.env` and fill values
  2. Install deps: `npm ci` inside `backend`
  3. Run migrations: `npm run migrate`
  4. Start: `npm run dev`

## Frontend
- React 18 + Vite + Tailwind
- Run:
  1. `npm ci` inside `frontend`
  2. `npm run dev`

## Notes
- Replace mocked M-Pesa flow with real Daraja integration
- Configure CORS and API base URL via `VITE_API_BASE`
