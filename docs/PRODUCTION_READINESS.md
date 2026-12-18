# Non, Mais — production readiness and implementation status

## Changes included in this implementation pass

- Removed demo-role login buttons and client-side demo authentication, including the demo Admin entry point.
- Removed persisted user objects from browser localStorage. Supabase Auth session + database profile now hydrate the current user.
- Added loading-aware route guards so protected routes do not redirect before the Auth session check completes.
- Made core data services fail closed when Supabase is missing or a database query fails; removed localStorage persistence for catalogues, reservations, trainers and gallery media.
- Added email-confirmation-aware signup creation for parent/child, AVS and trainer records through the database signup trigger.
- Added password reset request and password update screens using Supabase Auth.
- Added Admin overview queries based on live profiles, children and enrollments, plus AVS profile verification controls.
- Added database-enforced reservation cancellation and rebooking, aggregate-only seat availability, and server-side progress updates that do not allow participants to issue their own certificates.
- Added trainer attendance start/end RPCs, restricted to verified trainers assigned to the session.
- Added the new migrations `0004_production_hardening.sql` and `0005_trainer_attendance.sql`.

## First Admin bootstrap

After creating the first user account through the application, identify that user's UUID in Supabase Auth, then run this statement in the Supabase SQL Editor, replacing the UUID:

```sql
begin;
drop trigger if exists protect_profile_role on public.profiles;
update public.profiles
set role = 'admin'
where id = 'REPLACE-WITH-AUTH-USER-UUID';
create trigger protect_profile_role before update on public.profiles
for each row execute function public.protect_profile_role();
commit;
```

Only an operator with privileged access to the Supabase project should perform this operation. Never expose the service-role key in the frontend.

## Remaining before real users

- Complete the Arabic translation catalogue and verify right-to-left behavior across every page, form, modal and dashboard. The current UI is still predominantly French.
- Complete Admin user lifecycle tools (search, inspect, suspend/reactivate, safe deletion and role review).
- Finish the full AVS availability editor and matching lifecycle; the current matching score is still calculated in the client and should move to a trusted RPC/Edge Function before relying on it for high-impact decisions.
- Finish course editing/deletion, module authoring, lesson video playback, quizzes and validated completion rules.
- Build and issue certificates through a trusted backend process; progress completion is not certificate issuance.
- Integrate Zoom through server-side OAuth/API. Existing Zoom-style URLs are placeholders, not real provisioned meetings.
- Add transactional demo appointment management, email notifications, audit logs, rate limits, monitoring, backups and a tested restore process.
- Add automated unit/integration tests and run a complete `npm ci`, `npm run lint` and `npm run build` in an environment with package-registry access.
- Review data retention, parental consent, child-data access, privacy notices and Tunisian/EU data-protection requirements before launch.

## Verification performed in this pass

- Source ZIP extracted and reviewed.
- TypeScript/TSX transpile syntax check: 31 source/config files, zero syntax diagnostics.
- Full TypeScript type-check and Vite build were not completed because dependencies could not be installed in this execution environment (package installation timed out; `node_modules` is absent). Treat the code as unverified until the dependency-backed checks pass.
- SQL migrations were reviewed statically but were not executed against a live Supabase project. Apply them to a disposable development project and test every RLS policy/RPC before production.
