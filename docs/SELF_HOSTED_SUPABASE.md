# Non, Mais — self-hosted Supabase deployment plan

> Historical architecture note: legacy localStorage paths mentioned in this document were removed from core data services in the current hardening pass. See migrations 0004–0005 and `PRODUCTION_READINESS.md`.


## Target

Keep the React/Vite frontend deployable on Vercel for previews while the production data/auth stack runs on the physical Non, Mais server.

```text
Users
  |
  +-- HTTPS --> Nginx --> React/Vite
  |
  +-- HTTPS --> Supabase API/Auth
                    |
                    +--> PostgreSQL
                    +--> Storage
                    +--> Realtime
                    +--> Studio (admin/private)
```

## Server rules

- Put Nginx/Caddy in front of Supabase.
- Use HTTPS everywhere.
- Do not expose PostgreSQL directly to the internet.
- Keep Supabase service-role secrets server-side only.
- Back up PostgreSQL off the physical server.
- Test restore procedures before going live.
- Monitor disk, RAM, CPU, database health and certificate expiry.

## Application environment

Browser-safe variables:

```text
VITE_SUPABASE_URL=https://supabase.example.tld
VITE_SUPABASE_ANON_KEY=...
```

Never use `SUPABASE_SERVICE_ROLE_KEY` as a `VITE_` variable.

## Migration

Apply:

`supabase/migrations/0001_non_mais_platform.sql`

Then create/verify an AVS account and an AVS professional profile. The `verified` flag controls whether an AVS appears in parent recommendations.

## Next backend pass

The current V4 introduces the shared backend foundation and switches authentication plus the new matching/community/review features to Supabase when configured. The existing training/catalog/reservation/gallery modules still have legacy localStorage paths. They should be migrated next to PostgreSQL + Supabase Storage so the entire platform uses one shared source of truth.
