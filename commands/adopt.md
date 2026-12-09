# /adopt

Full install of privacy-first user adoption tracking into the **current** app.

Detect the stack first:

- **Next.js App Router + Supabase Auth** → `references/nextjs-supabase.md`
- **Vite + Express + Supabase DB** → `references/vite-express-supabase.md`

Follow the `/adopt` checklist in `SKILL.md`. Also read:

- `references/privacy.md`
- `templates/` for copy-paste starters

Do not refuse Vite + Express. Do not track IP or user-agent.
Do not break product flows if recording fails.
Do not record usage from the browser with a forged actor.
