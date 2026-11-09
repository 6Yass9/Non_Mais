-- Non, Mais Pro trainer accounts and course assignments.
-- Run after 0001_non_mais_platform.sql and 0002_backend_completion.sql.

alter type public.app_role add value if not exists 'trainer';

-- Allow self-registration as AVS or trainer, but these accounts remain unverified/pending
-- and receive no elevated access until an administrator approves and assigns work.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public
as $$
declare requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role','user');
  if requested_role not in ('parent','avs','user','trainer') then requested_role := 'user'; end if;
  insert into public.profiles(id,email,first_name,last_name,name,phone,role)
  values(new.id,new.email,new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name',
         concat_ws(' ',new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name'),
         new.raw_user_meta_data->>'phone',requested_role::public.app_role)
  on conflict(id) do nothing;
  return new;
end $$;

create table if not exists public.trainer_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  specialty text not null,
  bio text not null default '',
  experience_years integer not null default 0 check(experience_years >= 0),
  qualifications text[] not null default '{}',
  status text not null default 'pending' check(status in ('pending','verified','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trainer_course_assignments (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(trainer_id,course_id)
);

alter table public.trainer_profiles enable row level security;
alter table public.trainer_course_assignments enable row level security;

create policy "trainer profile self or admin read" on public.trainer_profiles
for select using(user_id=auth.uid() or public.is_admin());
create policy "trainer profile self create" on public.trainer_profiles
for insert with check(user_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='trainer'));
create policy "trainer profile self update limited" on public.trainer_profiles
for update using(user_id=auth.uid() or public.is_admin())
with check(user_id=auth.uid() or public.is_admin());

create or replace function public.protect_trainer_status() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() then new.status := old.status; end if;
  return new;
end $$;
drop trigger if exists trainer_status_admin_only on public.trainer_profiles;
create trigger trainer_status_admin_only before update on public.trainer_profiles
for each row execute function public.protect_trainer_status();

create policy "trainer sees own course assignments" on public.trainer_course_assignments
for select using(trainer_id=auth.uid() or public.is_admin());
create policy "admin manages trainer assignments" on public.trainer_course_assignments
for all using(public.is_admin()) with check(public.is_admin());

create index if not exists trainer_course_assignments_trainer_idx on public.trainer_course_assignments(trainer_id);
create index if not exists trainer_course_assignments_course_idx on public.trainer_course_assignments(course_id);


-- Trainers can see reservation counts for sessions attached to courses assigned to them.
create policy "trainer reads reservations for assigned courses" on public.reservations
for select using (exists(
  select 1 from public.trainer_course_assignments a
  where a.course_id=reservations.course_id and a.trainer_id=auth.uid()
));


-- Expose only the profile rows of participants enrolled in courses assigned to the trainer.
-- The frontend selects the name field only; no parent/child or AVS matching records are granted.
create policy "trainer reads assigned course participants" on public.profiles
for select using (exists(
  select 1 from public.reservations r
  join public.trainer_course_assignments a on a.course_id=r.course_id
  where r.user_id=profiles.id and a.trainer_id=auth.uid() and r.status='reserved'
));
