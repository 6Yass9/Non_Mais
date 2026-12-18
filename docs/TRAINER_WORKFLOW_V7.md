# Non, Mais Pro — Trainer workflow (V7)

> Historical V7 note: the browser-local demo behavior described below has been superseded. Current trainer profiles, assignments and attendance require Supabase; see migrations 0003–0005 and `PRODUCTION_READINESS.md`.


## Account lifecycle

1. A trainer chooses **Je suis formateur** from the Non, Mais Pro sign-up screen.
2. They provide their contact details, specialty, years of experience, qualifications, and professional bio.
3. The account is created with `trainer` role and a `pending` trainer profile.
4. An administrator reviews the profile and changes its status to `verified` or `suspended`.
5. Only verified trainers appear in the Admin course-assignment selector.
6. Admin assigns one or more courses to a trainer.
7. The trainer dashboard lists only assigned courses, their sessions, reservation totals, and participant names for those assigned sessions.

## Permissions

- Trainers cannot access the shared Admin dashboard.
- Trainers cannot manage parents, children, AVS matching, global catalogue settings, or other trainers.
- Trainers can read only their own course assignments.
- Trainers can see reservation counts for sessions belonging to assigned courses.
- Course creation, trainer approval, and assignment remain Admin actions.

## Development mode without Supabase

Trainer profiles and assignments use browser `localStorage`. This is demonstration-only: records are local to the browser and are not shared between devices or users. The seeded `Formateur Démo` account is available in the login demonstration panel.

## Supabase setup (when ready)

Run migrations in this order:

1. `0001_non_mais_platform.sql`
2. `0002_backend_completion.sql`
3. `0003_trainer_accounts.sql`

The third migration adds the `trainer` application role, `trainer_profiles`, and `trainer_course_assignments`, plus the related Row Level Security policies.

## Not included yet

This first trainer release does not yet include trainer-controlled attendance marking, direct participant messaging, trainer-created course content, payout/payment management, or downloadable trainer reports. These should be designed as separate permissions and workflows before implementation.
