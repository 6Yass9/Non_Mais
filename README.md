# Non, Mais — Supabase-backed platform and production-hardening pass

Non, Mais is an inclusive-education platform with Parent, AVS, Non, Mais Pro and Admin spaces.

## What V5 adds

### Parent ↔ AVS matching
- Parent selects a child.
- AVS recommendations use needs/specialisations, zone/distance, languages, experience, certifications, availability and verified reviews.
- Matching weights are configurable by Admin.
- The platform explains why a profile is recommended.
- Parent sends a connection request.
- AVS accepts/rejects and can start the accompaniment.
- Exact home addresses are not exposed.

### Professional AVS profiles
- Public display name
- Bio
- Geographical zone
- Specialisations
- Experience
- Age groups
- Languages
- Availability
- Certifications
- Verification status
- Ratings

A newly registered AVS remains unverified until the Admin validates the profile.

### Community
- Parents can publish experiences, questions and educational resources.
- Admin can publish official posts, pin posts and moderate/delete content.
- AVSs can read and react, but cannot publish or comment.
- Supabase Realtime is enabled for community posts.

### Verified reviews
- A review is allowed only after an active Parent ↔ AVS relationship has been running for at least 7 days.
- 1–5 stars + comment.
- One review per relationship.
- Reviews are linked to the real relationship and marked verified.
- AVS receives an in-app notification when reviewed.

### Real training backend
- Courses are stored in PostgreSQL when Supabase is configured.
- Sessions are stored in PostgreSQL.
- Reservations use a transaction-safe database RPC that locks the session before checking capacity, preventing overbooking.
- Enrollments/progress are stored in PostgreSQL.
- The original catalogue is seeded by the migration.

### Real media storage
- Gallery media uses Supabase Storage instead of localStorage.
- Training videos use a private Storage bucket and signed URLs.
- Avatars have a dedicated bucket.
- Large media is never stored as browser localStorage in Supabase mode.

### Notifications
- In-app notifications are stored in PostgreSQL.
- Connection requests/acceptance and reviews generate notifications.
- Dashboard includes a notification panel.

### AVS availability
The database includes day/time availability records so availability can become a first-class matching factor. The current profile editor still provides a simple availability field; structured availability UI can be expanded later.

## Backend architecture

Development:

```text
React / Vite
     |
     v
Supabase project
  |-- Auth
  |-- PostgreSQL
  |-- Storage
  |-- Realtime
  `-- RLS
```

Final production target:

```text
Internet
   |
   v
Nginx / HTTPS
   |
   +--> Non, Mais React/Vite
   |
   `--> Supabase self-hosted
          |-- PostgreSQL
          |-- Auth
          |-- Storage
          |-- Realtime
          `-- API / Studio
```

The physical server is intentionally a later deployment step. You can develop against a hosted Supabase project first and migrate to self-hosted Supabase when the product is ready.

## 1. Create a Supabase development project

Create a Supabase project for development.

Run all migrations in order:

```text
supabase/migrations/0001_non_mais_platform.sql
supabase/migrations/0002_backend_completion.sql
supabase/migrations/0003_trainer_accounts.sql
supabase/migrations/0004_production_hardening.sql
supabase/migrations/0005_trainer_attendance.sql
```

The second migration creates:
- courses
- training sessions
- reservations
- enrollments
- gallery items
- AVS availability
- notifications
- matching settings
- Storage buckets/policies
- transaction-safe reservation RPC
- notification triggers
- catalogue seed data

Do NOT put a service-role key in the frontend.

## 2. Configure local development

Copy:

```text
.env.example
```

to:

```text
.env.local
```

and set:

```text
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

The browser uses only the anon/publishable key. Security is enforced by PostgreSQL RLS.

Without these variables, authentication and data-changing features are disabled. Browser localStorage is not used as an identity, permissions, booking, or learning-progress store.

## 3. Start the project

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

Type check:

```bash
npm run lint
```

## 4. First Supabase verification checklist

After applying the migrations:

1. Create a Parent account (child records are created by the signup trigger, including when email confirmation is enabled).
2. Create an AVS account (its AVS profile starts unverified).
3. Log in as the AVS and complete the professional profile.
4. Verify the AVS profile from the Admin dashboard.
5. Create/login as a Parent and create a child with needs such as `TSA / Autisme`.
6. Open `Trouver un AVS`.
7. Confirm the verified AVS appears in recommendations.
8. Send a connection request.
9. Log in as the AVS and accept it.
10. Start the accompaniment.
11. For development only, set/seed `started_at` appropriately if you need to test the 7-day review rule without waiting seven days.
12. Test the review.
13. Test Community with Parent/Admin/AVS accounts.
14. Create a Pro training from Admin.
15. Create multiple sessions with capacities.
16. Reserve the same session from two accounts and verify capacity is respected.
17. Upload a gallery image/video.
18. Upload a training video and verify it is served from Storage.
19. Test trainer attendance start/end on an assigned session.
20. Test a reservation cancellation and rebooking.

## 5. Important security rules

- Never expose a Supabase service-role key in Vite.
- Do not expose exact home addresses to AVSs.
- Do not trust frontend-only matching scores for sensitive decisions; the next hardening pass should move the final matching calculation to a trusted Postgres RPC/Edge Function.
- Keep database RLS enabled.
- Keep training videos private.
- Use HTTPS in any shared environment.
- Configure SMTP before relying on production Auth email flows.
- Configure off-server PostgreSQL backups before production.

## 6. Zoom

The Admin workflow still generates a Zoom-style placeholder link.

It is NOT a real Zoom meeting automatically created by the Zoom API.

For production, add Zoom OAuth/API integration through a server-side Edge Function or backend so Admin-created sessions receive real meeting URLs without exposing credentials.

## 7. What remains before production

The core application is now backend-oriented, but these should be completed before real users:

- configure and test password reset/email verification redirects and SMTP
- complete structured AVS availability editor
- trusted backend/RPC matching engine
- production Zoom API integration
- email notification delivery
- full Admin user CRUD and account lifecycle management (AVS verification is now available)
- certificate generation/storage and trusted issuance workflow
- production media limits and virus/content scanning strategy
- audit logs
- automated tests and a complete dependency-backed build/type-check
- database backup/restore procedure
- self-hosted Supabase deployment
- Nginx/HTTPS/domain
- monitoring

Vercel can still be used for frontend previews while the final backend remains separate.

## GitHub / Vercel

`vercel.json` contains the SPA rewrite needed for React Router.

Push the project to GitHub and connect the repository to Vercel for preview deployments. Add the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in Vercel when you want the deployed frontend to use Supabase.



## V6 — Split entry and separated platform experiences

The application now opens on a platform chooser (`/`) with two destinations:
- `/non-mais`: the Non, Mais public showcase and inclusion-school experience.
- `/pro`: the Non, Mais Pro public showcase and training/coaching catalogue.

Each side has its own sign-in and sign-up entry point (`/login?platform=non-mais` or `/login?platform=pro`). The selected platform is retained through authentication. Parent and AVS accounts can access both experiences; Pro-only participant accounts are routed to Non, Mais Pro. Admin accounts always use the shared administration dashboard at `/dashboard/admin`.

The existing long-form Non, Mais landing page has been preserved at `/non-mais`. The existing Non, Mais Pro landing/catalogue remains at `/pro`. A short loading transition is shown when navigating between destinations. Role guards protect the parent, AVS and admin dashboard routes.

The platform chooser and split public experiences remain in place. The production-oriented pass now requires Supabase for authentication and data mutations; demo-role authentication and browser-persisted user identity have been removed.


## V7 — Formateurs Non, Mais Pro

- Les formateurs disposent d'un type de compte dédié et d'un tableau de bord distinct.
- L'inscription formateur collecte spécialité, expérience, qualifications et biographie.
- Les nouveaux profils sont en attente de validation.
- L'administration peut attribuer les formations aux formateurs vérifiés depuis le catalogue.
- Le formateur ne voit que les formations qui lui sont attribuées.
- Les comptes formateurs et les affectations sont stockés dans Supabase. Les inscriptions créent un profil en attente de validation.

### Migration Supabase supplémentaire

Exécuter les migrations 0001 à 0005 dans l’ordre indiqué dans la section de configuration Supabase.
Les inscriptions formateurs utilisent la table `trainer_profiles` et les affectations utilisent `trainer_course_assignments`.

Detailed trainer permissions and workflow: `docs/TRAINER_WORKFLOW_V7.md`.


## Current implementation notes

The current code removes demo login accounts and browser-persisted user identity. Supabase Auth sessions are the only source of signed-in identity. Data mutations fail closed if Supabase is not configured. Parent/child and trainer signup metadata is handled by the database signup trigger so records are created even when email confirmation is required. Reservation cancellation, aggregate-only session availability, progress updates and trainer attendance use database RPCs.

Arabic translation coverage and a complete RTL review are not yet finished; the UI is still predominantly French. Do not treat the current build as production-ready until the remaining items in `docs/PRODUCTION_READINESS.md` are completed and a dependency-backed build/test run passes.
