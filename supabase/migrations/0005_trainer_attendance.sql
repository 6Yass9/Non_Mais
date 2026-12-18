-- Trainer attendance lifecycle. Trainers can only record their own assigned sessions.
create table if not exists public.trainer_attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions(id) on delete cascade,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique(session_id,trainer_id),
  check(ended_at is null or ended_at >= started_at)
);
alter table public.trainer_attendance enable row level security;
create policy "trainer attendance own or admin read" on public.trainer_attendance
  for select using(trainer_id=auth.uid() or public.is_admin());
create policy "admin manages trainer attendance" on public.trainer_attendance
  for all using(public.is_admin()) with check(public.is_admin());

create or replace function public.start_trainer_attendance(p_session_id uuid)
returns public.trainer_attendance
language plpgsql security definer set search_path=public
as $$
declare v_course_id uuid; v_status text; v_row public.trainer_attendance;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select s.course_id into v_course_id from public.training_sessions s where s.id=p_session_id;
  if v_course_id is null then raise exception 'SESSION_NOT_FOUND'; end if;
  select status into v_status from public.trainer_profiles where user_id=auth.uid();
  if v_status is distinct from 'verified' then raise exception 'TRAINER_NOT_VERIFIED'; end if;
  if not exists(select 1 from public.trainer_course_assignments a where a.course_id=v_course_id and a.trainer_id=auth.uid()) then
    raise exception 'SESSION_NOT_ASSIGNED';
  end if;
  insert into public.trainer_attendance(session_id,trainer_id,started_at,ended_at)
  values(p_session_id,auth.uid(),now(),null)
  on conflict(session_id,trainer_id) do update set started_at=now(),ended_at=null
    where public.trainer_attendance.ended_at is not null
  returning * into v_row;
  if v_row.id is null then raise exception 'ATTENDANCE_ALREADY_OPEN'; end if;
  return v_row;
end $$;
grant execute on function public.start_trainer_attendance(uuid) to authenticated;

create or replace function public.finish_trainer_attendance(p_attendance_id uuid)
returns public.trainer_attendance
language plpgsql security definer set search_path=public
as $$
declare v_row public.trainer_attendance;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  update public.trainer_attendance set ended_at=now()
  where id=p_attendance_id and trainer_id=auth.uid() and ended_at is null
  returning * into v_row;
  if v_row.id is null then raise exception 'ATTENDANCE_NOT_OPEN'; end if;
  return v_row;
end $$;
grant execute on function public.finish_trainer_attendance(uuid) to authenticated;
