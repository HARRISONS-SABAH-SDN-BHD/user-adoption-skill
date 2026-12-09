# Privacy rules

This skill installs **first-party, server-side** usage analytics for signed-in users.

## Never store

- Visitor IP addresses or derived geo
- User-Agent strings
- Passwords, OTP / magic-link codes
- Access tokens, refresh tokens, API keys
- Raw search box text
- Free-form customer names, notes, or message bodies
- Full page HTML or request bodies

## Allowed on events

- Event name, timestamp, application, version, environment
- `user_id` and `session_id`:
  - **Supabase Auth apps:** taken from the JWT inside a security-definer RPC
    (browser callers must not set these)
  - **Vite + Express apps:** taken from a trusted `actor` built in Express
    middleware and passed only with the service-role client
- Role, optional tenant/branch/workspace id (sanitized identifiers)
- Page / module labels
- Entity type + short identifier (allow-listed pattern)
- Success flag, duration_ms
- Allow-listed metadata keys only (counts, flags, short codes)

## Report-only auth fields

`auth.users.last_sign_in_at` may appear on the adoption **report** for admins
when Supabase Auth is in use. App-auth hosts should join their own user table
instead. Do not copy last-sign-in onto every event row.

## Recording failures

If `usage_record_usage` fails, the product action (login, page render, export)
must still complete. Swallow and optionally log server-side; never throw to the user.

## Anonymous visitors

This skill does **not** track anonymous page views. Identity comes from
Supabase Auth **or** the host app session on Express. Unauthenticated inserts
are limited to carefully allow-listed cases (for example login-page
`error_occurred`).
