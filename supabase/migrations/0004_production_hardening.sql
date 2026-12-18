-- Production hardening: keep capacity, cancellation and learning progress on the server.
-- Apply after 0001, 0002 and 0003.

-- A user must not be able to mutate their own reservation's session/course fields.
drop policy if exists "own reservations cancel" on public.reservations;
-- Admins retain full management rights through the existing admin policy.

-- Permit a user to reserve again after cancelling a previous reservation.
alter table public.reservations drop constraint if exists reservations_user_id_session_id_key;
create unique index if not exists reservations_one_active_session_per_user
  on public.reservations(user_id, session_id) where status='reserved';

create or replace function public.cancel_training_reservation(p_reservation_id uuid)
returns boolean
language plpgsql security definer set search_path=public
as $$
declare affected integer;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  update public.reservations set status='cancelled'
  where id=p_reservation_id and user_id=auth.uid() and status='reserved';
  get diagnostics affected = row_count;
  if affected=0 then raise exception 'RESERVATION_NOT_FOUND'; end if;
  return true;
end $$;
grant execute on function public.cancel_training_reservation(uuid) to authenticated;

-- Participants may submit progress only; certificate issuance is reserved to trusted admin workflows.
drop policy if exists "own enrollments insert" on public.enrollments;
drop policy if exists "own enrollments update" on public.enrollments;
create or replace function public.update_course_progress(p_course_id uuid, p_progress integer)
returns public.enrollments
language plpgsql security definer set search_path=public
as $$
declare v_role public.app_role; v_course public.courses; v_enrollment public.enrollments;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_progress < 0 or p_progress > 100 then raise exception 'INVALID_PROGRESS'; end if;
  select role into v_role from public.profiles where id=auth.uid();
  select * into v_course from public.courses where id=p_course_id;
  if not found then raise exception 'COURSE_NOT_FOUND'; end if;
  if not public.is_admin() and (v_role is null or not (v_role = any(v_course.audience))) then raise exception 'COURSE_NOT_ALLOWED'; end if;
  insert into public.enrollments(user_id,course_id,progress,status,certificate_issued)
  values(auth.uid(),p_course_id,p_progress,case when p_progress=100 then 'completed' else 'in-progress' end,false)
  on conflict(user_id,course_id) do update
    set progress=greatest(public.enrollments.progress,excluded.progress),
        status=case when greatest(public.enrollments.progress,excluded.progress)=100 then 'completed' else 'in-progress' end,
        updated_at=now()
  returning * into v_enrollment;
  return v_enrollment;
end $$;
grant execute on function public.update_course_progress(uuid,integer) to authenticated;

-- Never expose direct participant updates to the certificate flag.
create policy "admin manages enrollment records" on public.enrollments
  for all using(public.is_admin()) with check(public.is_admin());

-- Enforce that a reservation RPC can only reserve an active session in the future.
create or replace function public.reserve_training_session(p_course_id uuid, p_session_id uuid)
returns public.reservations
language plpgsql security definer set search_path=public
as $$
declare v_session public.training_sessions; v_count integer; v_res public.reservations; v_role public.app_role; v_course public.courses;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_session from public.training_sessions
    where id=p_session_id and course_id=p_course_id and session_date >= current_date
    for update;
  if not found then raise exception 'SESSION_NOT_FOUND'; end if;
  select * into v_course from public.courses where id=p_course_id;
  select role into v_role from public.profiles where id=auth.uid();
  if not public.is_admin() and (v_role is null or not (v_role = any(v_course.audience))) then raise exception 'COURSE_NOT_ALLOWED'; end if;
  if exists(select 1 from public.reservations where user_id=auth.uid() and session_id=p_session_id and status='reserved') then
    raise exception 'ALREADY_BOOKED';
  end if;
  select count(*) into v_count from public.reservations where session_id=p_session_id and status='reserved';
  if v_count >= v_session.capacity then raise exception 'SESSION_FULL'; end if;
  insert into public.reservations(user_id,course_id,session_id,status)
  values(auth.uid(),p_course_id,p_session_id,'reserved') returning * into v_res;
  insert into public.notifications(user_id,type,title,message,link)
  values(auth.uid(),'training','Réservation confirmée','Votre place pour la session a été réservée.','/pro/session/'||p_course_id::text);
  return v_res;
end $$;
grant execute on function public.reserve_training_session(uuid,uuid) to authenticated;

-- Keep public self-registration constrained to non-privileged roles and persist the signup zone.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public
as $$
declare requested_role text; child jsonb;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role','user');
  if requested_role not in ('parent','avs','user','trainer') then requested_role := 'user'; end if;
  insert into public.profiles(id,email,first_name,last_name,name,phone,role,zone)
  values(new.id,new.email,new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name',
    concat_ws(' ',new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name'),
    new.raw_user_meta_data->>'phone',requested_role::public.app_role,new.raw_user_meta_data->>'zone')
  on conflict(id) do nothing;

  -- Keep dependent signup records transactional even when email confirmation is enabled.
  if requested_role='parent' and jsonb_typeof(new.raw_user_meta_data->'children')='array' then
    for child in select value from jsonb_array_elements(new.raw_user_meta_data->'children') loop
      insert into public.children(parent_id,first_name,last_name,birth_date,school,grade,support_needs,need_types,support_level,languages,max_distance_km,zone,latitude,longitude)
      values(new.id,child->>'firstName',child->>'lastName',nullif(child->>'birthDate','')::date,coalesce(child->>'school',''),coalesce(child->>'grade',''),coalesce(child->>'supportNeeds',''),
        array(select jsonb_array_elements_text(coalesce(child->'needTypes','[]'::jsonb))),nullif(child->>'supportLevel',''),
        array(select jsonb_array_elements_text(coalesce(child->'languages','[]'::jsonb))),coalesce(nullif(child->>'maxDistanceKm','')::numeric,15),nullif(child->>'zone',''),
        nullif(child->>'latitude','')::double precision,nullif(child->>'longitude','')::double precision);
    end loop;
  elsif requested_role='avs' then
    insert into public.avs_profiles(user_id,display_name,zone,verified)
    values(new.id,concat_ws(' ',new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name'),coalesce(new.raw_user_meta_data->>'zone',''),false)
    on conflict(user_id) do nothing;
  elsif requested_role='trainer' then
    insert into public.trainer_profiles(user_id,specialty,bio,experience_years,qualifications,status)
    values(new.id,coalesce(new.raw_user_meta_data->>'trainer_specialty','À préciser'),coalesce(new.raw_user_meta_data->>'trainer_bio',''),
      coalesce(nullif(new.raw_user_meta_data->>'trainer_experience_years','')::integer,0),
      array(select jsonb_array_elements_text(coalesce(new.raw_user_meta_data->'trainer_qualifications','[]'::jsonb))),'pending')
    on conflict(user_id) do nothing;
  end if;
  return new;
end $$;

-- Aggregate-only availability is safe to expose; reservation identities remain private.
create or replace function public.get_session_availability(p_course_id uuid)
returns table(session_id uuid, booked integer, capacity integer)
language sql stable security definer set search_path=public
as $$
  select s.id,
    (select count(*)::integer from public.reservations r where r.session_id=s.id and r.status='reserved') as booked,
    s.capacity
  from public.training_sessions s
  where s.course_id=p_course_id;
$$;
grant execute on function public.get_session_availability(uuid) to anon,authenticated;

-- AVS verification must remain admin-controlled on both INSERT and UPDATE.
create or replace function public.protect_avs_verification() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() then
    if tg_op='INSERT' then new.verified := false;
    else new.verified := old.verified;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_avs_verification on public.avs_profiles;
create trigger protect_avs_verification before insert or update on public.avs_profiles
for each row execute function public.protect_avs_verification();

-- Trainer verification/suspension is admin-only, including initial row creation.
create or replace function public.protect_trainer_status() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() then
    if tg_op='INSERT' then new.status := 'pending';
    else new.status := old.status;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trainer_status_admin_only on public.trainer_profiles;
create trigger trainer_status_admin_only before insert or update on public.trainer_profiles
for each row execute function public.protect_trainer_status();

-- A Parent may only request a verified AVS profile for their own child.
drop policy if exists "parent request connection" on public.avs_connections;
create policy "parent request verified avs connection" on public.avs_connections
for insert with check (
  parent_id=auth.uid()
  and exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid())
  and exists(select 1 from public.avs_profiles a where a.user_id=avs_id and a.verified=true)
);

-- Never trust author_role or author_name submitted by a browser.
create or replace function public.sync_community_author() returns trigger
language plpgsql security definer set search_path=public
as $$
declare actual_role public.app_role; actual_name text;
begin
  select role,name into actual_role,actual_name from public.profiles where id=auth.uid();
  if actual_role is null then raise exception 'PROFILE_REQUIRED'; end if;
  new.author_role := actual_role;
  new.author_name := coalesce(actual_name,'Membre');
  return new;
end $$;
drop trigger if exists community_posts_sync_author on public.community_posts;
create trigger community_posts_sync_author before insert on public.community_posts
for each row execute function public.sync_community_author();
drop trigger if exists community_comments_sync_author on public.community_comments;
create trigger community_comments_sync_author before insert on public.community_comments
for each row execute function public.sync_community_author();

drop policy if exists "parents and admin create posts" on public.community_posts;
create policy "parents and admin create posts" on public.community_posts for insert with check (
  author_id=auth.uid() and (public.is_admin() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='parent'))
);
drop policy if exists "parents/admin comment" on public.community_comments;
create policy "parents/admin comment" on public.community_comments for insert with check (
  author_id=auth.uid() and (public.is_admin() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='parent'))
);

-- Suspended or pending trainers cannot inspect assigned course participants or reservations.
drop policy if exists "trainer sees own course assignments" on public.trainer_course_assignments;
create policy "verified trainer sees own course assignments" on public.trainer_course_assignments
for select using (
  public.is_admin() or (trainer_id=auth.uid() and exists(
    select 1 from public.trainer_profiles tp where tp.user_id=auth.uid() and tp.status='verified'
  ))
);
drop policy if exists "trainer reads reservations for assigned courses" on public.reservations;
create policy "verified trainer reads reservations for assigned courses" on public.reservations
for select using (exists(
  select 1 from public.trainer_course_assignments a
  join public.trainer_profiles tp on tp.user_id=a.trainer_id and tp.status='verified'
  where a.course_id=reservations.course_id and a.trainer_id=auth.uid()
));
drop policy if exists "trainer reads assigned course participants" on public.profiles;
create policy "verified trainer reads assigned course participants" on public.profiles
for select using (exists(
  select 1 from public.reservations r
  join public.trainer_course_assignments a on a.course_id=r.course_id
  join public.trainer_profiles tp on tp.user_id=a.trainer_id and tp.status='verified'
  where r.user_id=profiles.id and a.trainer_id=auth.uid() and r.status='reserved'
));

-- Relationship participants and child linkage are immutable after creation.
create or replace function public.protect_connection_identity() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() and (
    new.parent_id is distinct from old.parent_id or
    new.avs_id is distinct from old.avs_id or
    new.child_id is distinct from old.child_id
  ) then raise exception 'CONNECTION_IDENTITY_IMMUTABLE'; end if;
  return new;
end $$;
drop trigger if exists protect_connection_identity on public.avs_connections;
create trigger protect_connection_identity before update on public.avs_connections
for each row execute function public.protect_connection_identity();

-- Status timestamps are server-generated so the seven-day review gate cannot be bypassed.
create or replace function public.protect_connection_transition() returns trigger
language plpgsql security definer set search_path=public
as $$
declare r public.app_role;
begin
  if public.is_admin() then return new; end if;
  select role into r from public.profiles where id=auth.uid();
  if r='avs' and new.avs_id=auth.uid() then
    if old.status='requested' and new.status='accepted' then
      new.accepted_at:=now(); new.started_at:=null; new.ended_at:=null; return new;
    end if;
    if old.status='requested' and new.status='rejected' then
      new.accepted_at:=null; new.started_at:=null; new.ended_at:=null; return new;
    end if;
    if old.status='accepted' and new.status='active' then
      new.started_at:=now(); new.ended_at:=null; return new;
    end if;
  end if;
  if r='parent' and new.parent_id=auth.uid() and new.status='ended' and old.status in ('requested','accepted','active') then
    new.ended_at:=now(); return new;
  end if;
  raise exception 'INVALID_CONNECTION_TRANSITION';
end $$;

create or replace function public.protect_post_pinning() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() then new.pinned:=false; end if;
  return new;
end $$;
drop trigger if exists protect_post_pinning on public.community_posts;
create trigger protect_post_pinning before insert or update on public.community_posts
for each row execute function public.protect_post_pinning();
