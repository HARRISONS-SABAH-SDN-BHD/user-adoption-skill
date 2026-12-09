# Vite + Express + Supabase DB install

Use this path when the app is **Vite + React Router** on the front end and
**Express** on the API, with Supabase used as the database (often via a
**service-role** server client). Auth may be Firebase, Leave App, custom JWT,
or similar — not Supabase Auth.

## Prerequisites

- `vite` + `react-router-dom`
- Express API (`server/` or `api/`)
- `@supabase/supabase-js` on the server with `SUPABASE_SERVICE_ROLE_KEY`
- An authenticated user object available in Express middleware (employee id,
  email, role, …)

## 1. Migration

Copy `templates/sql/001_usage.sql` into `supabase/migrations/` (or run in the
SQL editor). Edit:

- `usage_is_admin()` if you also use Supabase Auth RLS (optional for pure
  service-role apps — Express still gates `/api/adoption`)
- Eligible-user CTE in `usage_company` to join the real app-user table
- `usage_user_rows` email join: prefer the app-user table over `auth.users`
- Application name in the guard trigger (= `APP_NAME`)

`user_id` is **text** so employee numbers and other app keys work.

## 2. Server usage helpers

```
server/usage/contract.ts   ← from templates/lib/usage/contract.ts
server/usage/record.ts     ← from templates/lib/usage/record.ts
```

Or put them under `shared/usage/` if both server and a future worker need them.
Set `APP_NAME`, meaningful events, and `canViewAdoption` to the app’s roles
(e.g. `super_admin`).

## 3. Express routes

Wire [templates/server/adoption-routes.ts](../templates/server/adoption-routes.ts):

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/usage` | Optional batch recorder for authenticated callers |
| `GET` | `/api/adoption/report?days=7\|14\|30` | Gated report payload |

Prefer calling `recordUsage(db(), events, actor)` **inline** in existing
handlers (login, list, export) rather than relying on the browser to POST
events. If you expose `POST /api/usage`, build `actor` only from
`requireAppUser` — never from the request body.

```ts
await recordUsage(db(), loginEvents(crypto.randomUUID()), {
  user_id: user.employeeNumber,
  user_role: user.role,
  session_id: sessionId, // server-minted uuid per login/session
});
```

## 4. Record call sites (server)

| Place | Events |
|-------|--------|
| Login success handler | `user_login` (+ session id) |
| Logout handler | `user_logout`, `session_ended` |
| Primary list / home API or page-load API | `home_viewed`, `list_viewed`, `searched` |
| Export / PDF route | `export_completed` / `export_failed` |
| Access denied | `access_denied` |
| Pending / waiting gate | `access_waiting` |
| Adoption report GET | `adoption_viewed` |

## 5. React report page

Copy:

- `templates/components/adoption-table.tsx` → `src/components/adoption-table.tsx`
  (remove the `"use client"` line)
- `templates/src/pages/AdoptionPage.tsx` → `src/pages/AdoptionPage.tsx`

Register a React Router route (e.g. `/adoption`) gated with `canViewAdoption`.
Show the nav link only for that role.

## 6. Environment

| Variable | Purpose |
|----------|---------|
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Server DB + RPC |
| `VITE_APP_ENV` | Stored on events (`UAT`, `production`, …) |
| `VITE_APP_VERSION` or package version | Release label on events / report |
| `ADOPTION_DEV_KEY` | Optional local report bypass via SQL gate |

## 7. Privacy differences vs Next.js

- Browser **must not** call `usage_record_usage` with the anon key and a
  forged actor. Service-role RPCs stay on the server.
- `user_id` is the app identity (employee number, etc.), not `auth.uid()`.
- `session_id` is minted by the server (or stable leave-session id), not a
  Supabase Auth JWT claim.

## 8. Verify

Run `/adopt-audit`, then open `/adoption` as an admin with a few recorded events.
