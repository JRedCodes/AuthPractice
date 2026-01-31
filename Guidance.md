# PROJECT: Supa PERN Flow (Supabase Auth + React + Express + Postgres)

## Goal
Build a full flow:
Landing page → Login/Signup (Google OAuth + Email OTP optional) → Onboarding → Core App.
Use Supabase for Auth + Postgres. Use Express as API server. Client calls Express with Supabase JWT.
Add a small core feature: "Notes" (or "Tasks") CRUD tied to the authenticated user.
Persist login across refresh. Handle logout. Gate onboarding.

## Constraints / Requirements
- Frontend uses Supabase publishable key only.
- Backend can use Supabase secret key if needed (server env only).
- Use Row Level Security (RLS) to enforce user isolation.
- Use React Router for navigation.
- Keep a clean folder structure and minimal, understandable code.

---

# 0) Repo structure (final)
repo/
  client/
  server/
  sql/
  README.md

---

# 1) CLIENT: Dependencies & Baseline Structure

## 1.1 Install client deps
From repo root:
- cd client
- npm i @supabase/supabase-js react-router-dom

## 1.2 Create/confirm env file: client/.env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<SUPABASE_PUBLISHABLE_KEY>
VITE_API_URL=http://localhost:8080

Restart client dev server after env changes.

## 1.3 Create client/src/supabase.js
- Create Supabase client using URL + publishable key.
- Export `supabase`.

## 1.4 Create Auth Context (client/src/auth/AuthProvider.jsx)
Implement:
- Holds `session`, `user`, `loading`
- On mount: supabase.auth.getSession()
- Subscribe: supabase.auth.onAuthStateChange()
- Expose actions:
  - signInWithGoogle()
  - signOut()
Return provider with value: { session, user, loading, signInWithGoogle, signOut }

## 1.5 Create hook (client/src/auth/useAuth.js)
Exports useAuth() to read context.

## 1.6 Create route guard components
- client/src/auth/RequireAuth.jsx
  - if loading: show "Loading..."
  - if no user: redirect to /login (or /)
  - else render children
- client/src/auth/RequireOnboarded.jsx
  - if loading: show
  - if no user: redirect /login
  - fetch profile onboarding flag
  - if not onboarded: redirect /onboarding
  - else render children

We will store onboarding status in `profiles.onboarded`.

## 1.7 Create pages
- client/src/pages/Landing.jsx
  - simple landing with button "Continue" → /login
- client/src/pages/Login.jsx
  - Google login button
  - (optional) email magic link/OTP later
  - if already logged in → route to /app (or /onboarding depending)
- client/src/pages/AuthCallback.jsx
  - Handle OAuth callback hash tokens:
    parse hash (access_token, refresh_token)
    supabase.auth.setSession({ access_token, refresh_token })
    redirect to /post-auth (or /)
- client/src/pages/PostAuth.jsx
  - After login: determine whether user is onboarded:
    - call profiles API or supabase query
    - if onboarded → navigate /app
    - else navigate /onboarding
- client/src/pages/Onboarding.jsx
  - minimal onboarding form:
    - display_name (text)
    - favorite_team (text) OR simple preference
  - save to `profiles` table with onboarded=true
  - then navigate /app
- client/src/pages/AppHome.jsx
  - core app: notes/tasks list + create note + delete note
  - calls Express API endpoints
- client/src/pages/NotFound.jsx

## 1.8 Router setup in client/src/App.jsx
Use React Router:
- "/" → Landing
- "/login" → Login
- "/auth/callback" → AuthCallback
- "/post-auth" → PostAuth (RequireAuth)
- "/onboarding" → Onboarding (RequireAuth)
- "/app" → AppHome (RequireAuth + RequireOnboarded)
- "*" → NotFound

Wrap the app in <AuthProvider> at the top-level in main.jsx.

---

# 2) DATABASE (Supabase Postgres): tables + RLS

Create SQL files in /sql and run in Supabase SQL editor.

## 2.1 profiles table (sql/01_profiles.sql)
- profiles.id uuid primary key references auth.users(id) on delete cascade
- email text
- display_name text
- onboarded boolean default false
- created_at timestamptz default now()

Enable RLS.
Policies:
- Select: user can select their own profile (auth.uid() = id)
- Insert: user can insert their own profile (auth.uid() = id)
- Update: user can update their own profile (auth.uid() = id)

Also create trigger to auto-create profile on new user signup:
- Function that inserts into profiles(id,email) values(new.id,new.email) on conflict do nothing
- Trigger on auth.users after insert

## 2.2 notes table (sql/02_notes.sql)
- notes.id bigserial primary key
- user_id uuid references auth.users(id) on delete cascade
- title text not null
- body text
- created_at timestamptz default now()

Enable RLS.
Policies:
- Select: user can select their notes (auth.uid() = user_id)
- Insert: user can insert notes with user_id = auth.uid()
- Update: user can update their notes (auth.uid() = user_id)
- Delete: user can delete their notes (auth.uid() = user_id)

---

# 3) SERVER: Express API with Supabase JWT verification

## 3.1 Initialize server
- cd server
- npm init -y
- npm i express cors dotenv @supabase/supabase-js
- npm i -D nodemon

Add scripts:
- "dev": "nodemon index.js"
- "start": "node index.js"

Create server/.env
PORT=8080
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_KEY=<SUPABASE_SECRET_KEY>   (server only, never commit)
SUPABASE_JWT_SECRET=<optional if needed; prefer verify via Supabase>

## 3.2 Create server/index.js
- Setup express json
- Setup cors for client origin http://localhost:5173
- Health route GET /health
- Auth middleware:
  - Read Authorization header: "Bearer <access_token>"
  - If missing: 401
  - Verify token by calling Supabase:
    - create admin supabase client with SERVICE_KEY
    - call `supabase.auth.getUser(access_token)`
    - if error: 401
    - attach req.user = user
- Protected routes:
  - GET /me → returns req.user (id, email)
  - GET /profile → queries profiles for req.user.id via Supabase admin client and returns it
  - POST /profile/onboard → update profiles set display_name, onboarded=true where id=req.user.id
  - GET /notes → list notes for user_id=req.user.id
  - POST /notes → create note for user_id=req.user.id
  - DELETE /notes/:id → delete note for user_id=req.user.id and id=:id

Important: For DB queries, you can either:
A) Use Supabase admin client on server, filtering by user_id, or
B) Use client JWT with RLS by passing the Authorization header to Supabase PostgREST.
For simplicity: use admin client but ALWAYS include user_id filters to enforce per-user access.

Return JSON responses; handle errors.

---

# 4) CLIENT ↔ SERVER Integration

## 4.1 Create client/src/api/http.js
- reads VITE_API_URL
- helper fetchWithAuth(path, options):
  - get session from supabase.auth.getSession()
  - attach Authorization: Bearer <access_token>
  - if 401:
    - optionally store "returnTo" in sessionStorage
    - redirect to /login
  - parse JSON

## 4.2 Use API in AppHome
- On mount: fetch notes
- Create note: POST /notes
- Delete note: DELETE /notes/:id

## 4.3 Onboarding page
- POST /profile/onboard with display_name
- On success navigate /app

## 4.4 Remembering where user left off (UX)
If API returns 401 due to expiration:
- store current route in sessionStorage as `returnTo`
- redirect to /login
On successful login (PostAuth):
- if returnTo exists, navigate there; else normal onboarding/app routing
- clear returnTo

---

# 5) DEV commands

## 5.1 Run client
- cd client
- npm run dev

## 5.2 Run server
- cd server
- npm run dev

Client uses VITE_API_URL=http://localhost:8080

---

# 6) Acceptance Criteria Checklist
- Visiting "/" shows landing page.
- Clicking login signs in with Google.
- After login, app routes to onboarding if profile.onboarded=false.
- Onboarding sets display_name and onboarded=true.
- After onboarding, user sees AppHome.
- AppHome can create/list/delete notes belonging only to the logged-in user.
- Logout returns user to landing/login and clears UI.
- Refreshing page keeps user logged in.
- If token expires and API returns 401, app redirects to login and after login returns user to the saved route.

---

# 7) Deliverables
- Implement all files and structure as described.
- Include SQL files in /sql and mention they must be run in Supabase.
- Add README with setup steps, env setup, run commands, and overview.
