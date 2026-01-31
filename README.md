# Supa PERN Flow

Supabase Auth + React (Vite) + Express API + Supabase Postgres (RLS) example app.

## Repo structure

- `client/`: React app
- `server/`: Express API
- `sql/`: SQL you must run in Supabase (tables + RLS + trigger)
- `Guidance.md`: original build plan / checklist

## Prereqs

- A Supabase project with Google OAuth configured
- Node.js + npm

## 1) Database setup (Supabase)

Run these in the Supabase SQL editor (in order):

- `sql/01_profiles.sql`
- `sql/02_notes.sql`

This creates:
- `profiles` (with `profiles.onboarded`)
- `notes`
- RLS policies for user isolation
- a trigger to auto-create a profile row on signup

## 2) Environment variables

### Client (`client/.env`)

Copy `client/.env.example` → `client/.env` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_URL` (default `http://localhost:8080`)

Restart the Vite dev server after changing env vars.

### Server (`server/.env`)

Copy `server/.env.example` → `server/.env`.

You have two options:

- **Preferred (prod)**: set `SUPABASE_SERVICE_KEY` (service role key) for server-side DB access.
- **Dev-friendly**: set `SUPABASE_ANON_KEY` (publishable) and the server will query using the user JWT + RLS (so you can run without a service key).

Also set:
- `SUPABASE_URL`
- `PORT` (default `8080`)
- `CLIENT_ORIGIN` (default `http://localhost:5173`)

## 3) Run locally

### Terminal 1: API server

```bash
cd server
npm run dev
```

Verify:

```bash
curl http://localhost:8080/health
```

### Terminal 2: client

```bash
cd client
npm run dev
```

Open `http://localhost:5173`.

## Auth features

- Google OAuth login
- Email/password signup + login
- Forgot password + reset password flow
- Session persistence across refresh
- Onboarding gate using `profiles.onboarded`

## App flow

- `/` → Landing
- `/login` → Google sign-in OR email/password login
- `/signup` → email/password signup
- `/forgot-password` → request a password reset email
- `/reset-password` → set a new password from the email link
- `/auth/callback` → completes OAuth and routes to post-auth
- `/post-auth` → checks profile onboarding status and routes:
  - onboarded → `/app`
  - not onboarded → `/onboarding`
- `/onboarding` → sets `profiles.display_name` and `profiles.onboarded=true`
- `/app` → notes CRUD using the Express API

## Production notes (email + redirects)

- In Supabase **Auth → URL Configuration**, make sure your production domain is set as the Site URL and that you allow redirects to:
  - `/auth/callback`
  - `/reset-password`
- If you enable email confirmations, configure a real SMTP provider so confirmations/resets are reliable at scale.

