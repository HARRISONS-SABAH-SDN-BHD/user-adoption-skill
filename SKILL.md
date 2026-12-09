---
name: user-adoption-skill
description: >-
  Installs a privacy-first user adoption report and server-side usage analytics
  into a Next.js App Router + Supabase Auth app, or a Vite + Express app that
  uses Supabase as its database. Tracks logins, sessions, feature use,
  workflows, DAU/WAU/MAU, and errors — never visitor IP or user-agent. Use when
  the user asks for an adoption page, usage analytics, DAU/WAU/MAU, /adopt,
  /adopt-audit, /adopt-event, or /adopt-report.
disable-model-invocation: true
license: MIT
metadata:
  version: "1.0.0"
---

# User adoption skill

Add an internal `/adoption` report and server-side event recording to the
**current** app.

Supported hosts:

| Stack | Report UI | Recording | Identity |
|-------|-----------|-----------|----------|
| **Next.js App Router + Supabase Auth** | `app/adoption/page.tsx` (RSC) | Server Actions / route handlers / RSC | `auth.uid()` inside RPC |
| **Vite + React Router + Express + Supabase DB** | `src/pages/AdoptionPage.tsx` | Express routes only | Trusted `actor` from Express session (service role) |

Privacy model: record **what signed-in people did**, not who visited anonymously.
**Never** store IP addresses, user agents, passwords, tokens, or raw search text.

## Commands

| Command | Action |
|---------|--------|
| `/adopt` | Full install into the current app |
| `/adopt-audit` | Audit recording, gates, and privacy |
| `/adopt-event <name>` | Add one event end-to-end |
| `/adopt-report` | Explain or extend report sections only |

Parse leading slash commands the same way. If the user says "add adoption tracking"
without a slash, run `/adopt`.

## Before you start

1. **Detect the stack** (do not refuse Vite + Express):
   - Next.js App Router if `app/` or `src/app/` + `next` dependency.
   - Vite + Express if `vite.config.*` + an Express `server/` (or `/api`) entry.
   - Supabase SQL is required for both (Auth JWT **or** service-role DB client).
2. If the stack is neither of the above, stop and explain what is supported.
3. Ask once (if unknown): application name string, report timezone (default `UTC`),
   which role may open `/adoption` (Next.js default `admin`/`super`; Vite apps
   often `super_admin`).
4. Read [references/privacy.md](references/privacy.md) and keep those rules.

## `/adopt` checklist

Copy this list and mark items as you go:

```
Adoption install:
- [ ] Stack detected (Next.js App Router OR Vite + Express)
- [ ] SQL migration applied from templates/sql/001_usage.sql
- [ ] usage helpers adapted (admin check, eligible users, APP_NAME)
- [ ] lib/usage/contract.ts + record.ts added and wired
- [ ] Login / logout / key screens call recordUsage (server only)
- [ ] /adoption UI + gated nav link
- [ ] Env wired for this host (see host guide)
- [ ] /adopt-audit passes
```

### Steps

1. **Schema** — Apply [templates/sql/001_usage.sql](templates/sql/001_usage.sql).
   Adapt `usage_is_admin()` / eligible-user helpers to the app's profiles / app-user
   table. Details: [references/schema.md](references/schema.md).

2. **Contract** — Copy [templates/lib/usage/](templates/lib/usage/) into the app
   (Next.js: `lib/usage/`; Vite+Express: shared path used by the server, e.g.
   `server/usage/` or `shared/usage/`). Set `APP_NAME`, `EVENT_NAMES`, role gate,
   and version/env helpers for this host.

3. **Record (server only)**
   - **Next.js:** call `recordUsage` from RSC, route handlers, or server actions.
   - **Vite + Express:** call `recordUsage` from Express handlers after auth
     middleware; pass the signed-in `actor` (never from the browser). See
     [references/vite-express-supabase.md](references/vite-express-supabase.md).
   Swallow DB errors so product flows still succeed.

4. **Report**
   - **Next.js:** [templates/app/adoption/page.tsx](templates/app/adoption/page.tsx)
     + [templates/components/adoption-table.tsx](templates/components/adoption-table.tsx).
   - **Vite + Express:** Express adoption API routes from
     [templates/server/adoption-routes.ts](templates/server/adoption-routes.ts),
     then [templates/src/pages/AdoptionPage.tsx](templates/src/pages/AdoptionPage.tsx)
     + the same adoption-table component (drop `"use client"` if present).

5. **Nav** — Show the Adoption link only when the viewer may open the page.

6. **Verify** — Run `/adopt-audit`.

Host guides:

- [references/nextjs-supabase.md](references/nextjs-supabase.md)
- [references/vite-express-supabase.md](references/vite-express-supabase.md)

Metric definitions: [references/metrics.md](references/metrics.md).

## `/adopt-audit`

Check and report:

- Events written only on the server (no browser → Supabase writes)
- No IP / user-agent / raw search / secrets in metadata or columns
- `recordUsage` failures do not break login, pages, or exports
- Report UI / APIs gated to admin (or configured role)
- Meaningful-use set matches product "real work"
- Login alone is **not** counted as adoption
- For Vite + Express: browser cannot call `usage_record_usage` with a forged actor

## `/adopt-event <name>`

1. Add `name` to SQL check constraint + `usage_record_usage` allow-list + `EVENT_NAMES`.
2. Add a builder in `contract.ts` with allow-listed metadata only.
3. Call `recordUsage` at the real **server** call site.
4. If it is meaningful use, add to `usage_is_meaningful`.
5. If it should appear on Features, extend `usage_feature_rows`.

## `/adopt-report`

Change **read/report** presentation or SQL report functions only.
Do not change the write path unless the user also asks for `/adopt-event`.

## Hosts

Install paths for Cursor, Claude Code, Codex, Gemini, Antigravity:
[references/hosts.md](references/hosts.md).

## Hard limits

- Do not add visitor IP, geo-from-IP, or user-agent tracking.
- Do not install analytics npm packages (no third-party trackers).
- Do not bump target-app dependencies unless a Supabase client is missing.
- Do not invent business metrics the app cannot compute from existing data.
- Do not record usage from the browser against the anon key.
