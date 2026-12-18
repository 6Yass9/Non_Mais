# Non, Mais — Supabase development setup

This project is intentionally being developed against Supabase before the physical server is introduced.

## Step 1 — Create a development Supabase project

Create a Supabase project in the dashboard.

## Step 2 — Run the database migrations

Run, in order:

1. `supabase/migrations/0001_non_mais_platform.sql`
2. `supabase/migrations/0002_backend_completion.sql`
3. `supabase/migrations/0003_trainer_accounts.sql`
4. `supabase/migrations/0004_production_hardening.sql`
5. `supabase/migrations/0005_trainer_attendance.sql`

The second migration creates the course/session/reservation/enrollment/media/availability/notification tables, RLS policies, Storage buckets, matching settings and catalogue seed.

## Step 3 — Configure the frontend

Copy `.env.example` to `.env.local`.

Set:

```text
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Never put the service-role key in `.env.local` or any Vite variable.

## Step 4 — Test accounts

Create:
- one Parent
- one AVS

The AVS profile starts unverified. An Admin must verify the AVS before the profile appears in matching recommendations.

Create the first Admin through the Supabase SQL Editor using the protected bootstrap statement in `PRODUCTION_READINESS.md`. Public signup cannot create an Admin role.

## Step 5 — Test the Parent ↔ AVS workflow

1. Parent creates a child.
2. Set child needs, for example `TSA / Autisme`.
3. AVS completes specialisations, zone, experience, languages and availability.
4. Admin verifies the AVS.
5. Parent opens `Trouver un AVS`.
6. Parent sends a request.
7. AVS accepts.
8. AVS starts the accompaniment.
9. After seven days, the Parent can submit a verified review.

## Step 6 — Test training

Admin creates a Non, Mais Pro training:
- choose online/video/in-person
- add sessions
- set capacity
- publish

For online sessions, V5 still generates a placeholder Zoom-style URL. Real Zoom API/OAuth must be added before production.

Reservation capacity is checked by a database RPC with row locking.

## Step 7 — Test Storage

Admin uploads:
- gallery image/video
- training video

Gallery files use the public `gallery` bucket.
Training videos use the private `training` bucket and are delivered through signed URLs.

## Step 8 — Realtime

Community posts are subscribed through Supabase Realtime when Supabase is configured.

## Before production

Do not use the development project as the final production database.

Before launch:
- create the production Supabase environment
- configure SMTP/Auth email
- configure real Zoom integration
- finish Admin user/AVS verification UI
- move final matching scoring to trusted RPC/Edge Function
- add automated tests
- configure backups
- deploy self-hosted Supabase to the physical server
- configure Nginx/HTTPS/domain


The application no longer trusts browser localStorage for user identity or core records. If Supabase is not configured, authentication and data mutations fail closed. Signup triggers create parent child rows and pending AVS/trainer profiles even when email confirmation is enabled.
