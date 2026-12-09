# /adopt-audit

Audit the current app's adoption / usage analytics.

Report findings as a short checklist with pass / fail / missing:

1. Server-only recording (no client beacons / no browser → Supabase writes)
2. No IP, user-agent, raw search text, or secrets in events
3. `recordUsage` swallows errors
4. `/adoption` (or `/api/adoption/report`) gated to admin/super/`super_admin`
5. Meaningful-use set excludes bare login
6. Schema RPCs present; reads limited to admins (or Express + service role after gate)
7. Nav link hidden from unauthorized users
8. **Vite + Express:** actor identity comes from middleware, not request body

Suggest concrete fixes; do not widen privacy scope.
