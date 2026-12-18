# Non, Mais V6 — Platform split

> Historical V6 note: demo/local data paths described below have been superseded by the production-hardening pass. Authentication and core data mutations now require Supabase. See `PRODUCTION_READINESS.md`.


## Routes
- `/` — initial split-screen gateway.
- `/non-mais` — existing Non, Mais public showcase.
- `/pro` — Non, Mais Pro public showcase and catalogue.
- `/login?platform=non-mais&mode=login|signup` — Non, Mais authentication entry.
- `/login?platform=pro&mode=login|signup` — Non, Mais Pro authentication entry.
- `/dashboard/admin` — shared admin dashboard.
- `/dashboard/parent/*` — Parent-only routes.
- `/dashboard/avs/*` — AVS-only routes.

## Access rules
- Parent and AVS accounts enter their Non, Mais dashboard from the Non, Mais sign-in flow and may also use Non, Mais Pro.
- Pro participant accounts use the Non, Mais Pro sign-in flow and are not allowed into the Non, Mais parent/AVS dashboard.
- Admin accounts are routed to the same `/dashboard/admin` regardless of which entry point they used.
- Public visitors can browse the public showcase/catalogue. Booking and account actions still require authentication.

## Supabase status
No Supabase project is required for this UI milestone. Existing demo/local data paths remain in place. The admin directory is a UI foundation and currently uses mock/demo records; it is not yet a live database-backed directory.

## Trainer workflow still to define
The existing V5 role model does not define a separate trainer account role. Before implementing trainer login and permissions, decide whether trainers should:
1. have their own login and manage only their assigned courses/sessions; or
2. be managed entirely by Admin, with no trainer login.
