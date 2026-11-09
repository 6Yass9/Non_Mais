-- Non, Mais V4 -> V5 backend completion
-- Courses, sessions, reservations, enrollments, media, availability and notifications.
create type public.delivery_mode as enum ('online','video','in-person');
create type public.reservation_status as enum ('reserved','cancelled');
create type public.notification_type as enum ('connection','review','community','training','system');

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  title text not null,
  description text not null default '',
  theme text not null default '',
  duration text not null default '',
  level text not null default '',
  audience public.app_role[] not null default '{}',
  thumbnail text,
  objectives text[] not null default '{}',
  prerequisite_legacy_id text,
  modules jsonb not null default '[]'::jsonb,
  platform text not null default 'non-mais' check(platform in ('non-mais','pro')),
  delivery_modes public.delivery_mode[] not null default '{}',
  video_path text,
  in_person_address text,
  zoom_link text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  legacy_id text,
  session_date date not null,
  session_time time not null,
  capacity integer not null check(capacity > 0),
  created_at timestamptz not null default now(),
  unique(course_id, session_date, session_time)
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  session_id uuid not null references public.training_sessions(id) on delete cascade,
  status public.reservation_status not null default 'reserved',
  reserved_at timestamptz not null default now(),
  unique(user_id, session_id)
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'in-progress' check(status in ('in-progress','completed')),
  progress integer not null default 0 check(progress between 0 and 100),
  certificate_issued boolean not null default false,
  updated_at timestamptz not null default now(),
  unique(user_id, course_id)
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  type text not null check(type in ('image','video')),
  path text not null,
  public_url text,
  name text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.avs_availability (
  id uuid primary key default gen_random_uuid(),
  avs_id uuid not null references public.avs_profiles(id) on delete cascade,
  day_of_week integer not null check(day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  unique(avs_id, day_of_week, start_time, end_time)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  message text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index sessions_course_idx on public.training_sessions(course_id);
create index reservations_session_idx on public.reservations(session_id);
create index reservations_user_idx on public.reservations(user_id);
create index enrollments_user_idx on public.enrollments(user_id);
create index gallery_created_idx on public.gallery_items(created_at desc);
create index availability_avs_idx on public.avs_availability(avs_id);
create index notifications_user_idx on public.notifications(user_id, created_at desc);

alter table public.courses enable row level security;
alter table public.training_sessions enable row level security;
alter table public.reservations enable row level security;
alter table public.enrollments enable row level security;
alter table public.gallery_items enable row level security;
alter table public.avs_availability enable row level security;
alter table public.notifications enable row level security;

create policy "courses public read" on public.courses for select using(true);
create policy "admin courses write" on public.courses for all using(public.is_admin()) with check(public.is_admin());
create policy "sessions public read" on public.training_sessions for select using(true);
create policy "admin sessions write" on public.training_sessions for all using(public.is_admin()) with check(public.is_admin());

create policy "own reservations read" on public.reservations for select using(user_id=auth.uid() or public.is_admin());
create policy "own reservations cancel" on public.reservations for update using(user_id=auth.uid() or public.is_admin()) with check(user_id=auth.uid() or public.is_admin());
create policy "admin reservations all" on public.reservations for all using(public.is_admin()) with check(public.is_admin());

create policy "own enrollments read" on public.enrollments for select using(user_id=auth.uid() or public.is_admin());
create policy "own enrollments insert" on public.enrollments for insert with check(user_id=auth.uid());
create policy "own enrollments update" on public.enrollments for update using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "admin enrollments write" on public.enrollments for all using(public.is_admin()) with check(public.is_admin());

create policy "gallery public read" on public.gallery_items for select using(true);
create policy "admin gallery write" on public.gallery_items for all using(public.is_admin()) with check(public.is_admin());

create policy "avs availability own read" on public.avs_availability for select using(
  exists(select 1 from public.avs_profiles a where a.id=avs_id and a.user_id=auth.uid()) or public.is_admin()
);
create policy "avs availability own write" on public.avs_availability for all using(
  exists(select 1 from public.avs_profiles a where a.id=avs_id and a.user_id=auth.uid()) or public.is_admin()
) with check(
  exists(select 1 from public.avs_profiles a where a.id=avs_id and a.user_id=auth.uid()) or public.is_admin()
);

create policy "own notifications read" on public.notifications for select using(user_id=auth.uid() or public.is_admin());
create policy "own notifications update" on public.notifications for update using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy "admin notifications write" on public.notifications for all using(public.is_admin()) with check(public.is_admin());

-- Transaction-safe reservation. Prevents two users from overbooking the same session.
create or replace function public.reserve_training_session(p_course_id uuid, p_session_id uuid)
returns public.reservations
language plpgsql
security definer
set search_path=public
as $$
declare
  v_session public.training_sessions;
  v_count integer;
  v_res public.reservations;
begin
  if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_session from public.training_sessions
    where id=p_session_id and course_id=p_course_id
    for update;
  if not found then raise exception 'SESSION_NOT_FOUND'; end if;
  if exists(select 1 from public.reservations where user_id=auth.uid() and session_id=p_session_id and status='reserved')
    then raise exception 'ALREADY_BOOKED'; end if;
  select count(*) into v_count from public.reservations where session_id=p_session_id and status='reserved';
  if v_count >= v_session.capacity then raise exception 'SESSION_FULL'; end if;
  insert into public.reservations(user_id,course_id,session_id)
  values(auth.uid(),p_course_id,p_session_id)
  returning * into v_res;
  insert into public.notifications(user_id,type,title,message,link)
  values(auth.uid(),'training','Réservation confirmée','Votre place pour la session a été réservée.','/pro/session/'||p_course_id::text);
  return v_res;
end $$;

grant execute on function public.reserve_training_session(uuid,uuid) to authenticated;

-- Matching settings controlled by Admin.
create table public.matching_settings (
  id boolean primary key default true,
  needs_weight numeric not null default 35 check(needs_weight between 0 and 100),
  availability_weight numeric not null default 20 check(availability_weight between 0 and 100),
  distance_weight numeric not null default 15 check(distance_weight between 0 and 100),
  experience_weight numeric not null default 10 check(experience_weight between 0 and 100),
  certification_weight numeric not null default 10 check(certification_weight between 0 and 100),
  language_weight numeric not null default 5 check(language_weight between 0 and 100),
  reviews_weight numeric not null default 5 check(reviews_weight between 0 and 100),
  max_radius_km numeric not null default 25 check(max_radius_km > 0),
  verified_only boolean not null default true,
  active_only boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.matching_settings(id) values(true) on conflict do nothing;
alter table public.matching_settings enable row level security;
create policy "matching settings read" on public.matching_settings for select using(auth.uid() is not null);
create policy "matching settings admin write" on public.matching_settings for all using(public.is_admin()) with check(public.is_admin());

alter table public.avs_profiles add column if not exists display_name text not null default '';

-- Helpful aggregate for displaying AVS ratings.
create or replace view public.avs_rating_summary as
select avs_id, round(avg(stars)::numeric,1) as average_rating, count(*)::integer as review_count
from public.avs_reviews group by avs_id;

-- Harden review creation: a client cannot spoof the parent/AVS ids.
drop policy if exists "eligible parent review" on public.avs_reviews;
create policy "eligible parent review" on public.avs_reviews for insert with check (
  parent_id=auth.uid()
  and exists(
    select 1 from public.avs_connections c
    where c.id=connection_id and c.parent_id=auth.uid() and c.avs_id=avs_id
      and c.status='active' and c.started_at is not null
      and c.started_at <= now() - interval '7 days'
  )
);

-- Automatically notify the other party on connection status changes.
create or replace function public.notify_connection_change() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if new.status='requested' and (tg_op='INSERT' or old.status is distinct from new.status) then
    insert into public.notifications(user_id,type,title,message,link)
    values(new.avs_id,'connection','Nouvelle demande de mise en relation','Un parent souhaite entrer en relation avec vous.','/dashboard/avs');
  elsif new.status='accepted' and (tg_op='INSERT' or old.status is distinct from new.status) then
    insert into public.notifications(user_id,type,title,message,link)
    values(new.parent_id,'connection','Demande acceptée','Votre demande de mise en relation a été acceptée.','/dashboard/parent/matching');
  end if;
  return new;
end $$;
drop trigger if exists connection_notifications on public.avs_connections;
create trigger connection_notifications after insert or update on public.avs_connections
for each row execute function public.notify_connection_change();

-- Realtime for notifications and training/community.
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.reservations;

-- Seed the original catalogue so connecting Supabase does not empty the existing platform.
insert into public.courses
(legacy_id,title,description,theme,duration,level,audience,thumbnail,objectives,prerequisite_legacy_id,modules,platform,delivery_modes,zoom_link,in_person_address)
values
('c1','Comprendre le rôle de l''AVS','Découvrez comment collaborer efficacement avec l''AVS de votre enfant.','Collaboration','1h 30m','Débutant',ARRAY['parent']::public.app_role[],'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&q=80&w=800',ARRAY['Comprendre les missions de l''AVS','Établir une communication saine','Suivre les progrès de l''enfant'],NULL,'[]'::jsonb,'non-mais','{}'::public.delivery_mode[],NULL,NULL),
('c2','Accompagner son enfant à la maison','Méthodes et astuces pour le soutien scolaire à domicile.','Soutien','2h','Intermédiaire',ARRAY['parent']::public.app_role[],'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&q=80&w=800',ARRAY['Créer un environnement propice','Gérer le temps','Encourager l''autonomie'],NULL,'[]'::jsonb,'non-mais','{}'::public.delivery_mode[],NULL,NULL),
('c3','Comprendre les émotions de son enfant','Des repères pour aider son enfant à reconnaître et mieux exprimer ses émotions.','Émotions','30m','Débutant',ARRAY['parent']::public.app_role[],'https://images.unsplash.com/photo-1512196650993-9c5950a4980a?auto=format&fit=crop&q=80&w=800',ARRAY['Reconnaître la joie','Exprimer la colère calmement'],NULL,'[]'::jsonb,'non-mais','{}'::public.delivery_mode[],NULL,NULL),
('c4','Formation initiale AVS','Les bases indispensables pour démarrer votre mission d''accompagnement.','Fondamentaux','10h','Starter',ARRAY['avs']::public.app_role[],'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&q=80&w=800',ARRAY['Cadre légal','Psychologie de l''enfant','Gestes de premiers secours'],NULL,'[]'::jsonb,'non-mais','{}'::public.delivery_mode[],NULL,NULL),
('c5','Accompagnement TSA','Spécialisation : Troubles du Spectre de l''Autisme.','Spécialisation','5h','Certified',ARRAY['avs']::public.app_role[],'https://images.unsplash.com/photo-1606092195730-5d6b4aaaf411?auto=format&fit=crop&q=80&w=800',ARRAY['Comprendre les particularités sensorielles','Communication alternative (PECS)','Gestion des crises'],'c4','[]'::jsonb,'non-mais','{}'::public.delivery_mode[],NULL,NULL),
('p1','Gérer son stress au quotidien','Des outils pratiques pour comprendre, réduire et mieux gérer le stress.','Stress management','2h','Tous niveaux',ARRAY['parent','avs']::public.app_role[],'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=900',ARRAY[]::text[],NULL,'[]'::jsonb,'pro',ARRAY['online','video','in-person']::public.delivery_mode[],'https://zoom.us/j/00000000001','Centre Non, Mais — Tunis'),
('p2','Maîtriser son temps et ses priorités','Méthodes simples pour organiser ses journées, ses priorités et sa charge mentale.','Time management','1h 30m','Débutant',ARRAY['parent','avs']::public.app_role[],'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&q=80&w=900',ARRAY[]::text[],NULL,'[]'::jsonb,'pro',ARRAY['online','video']::public.delivery_mode[],'https://zoom.us/j/00000000002',NULL),
('p3','Communication professionnelle','Développer une communication claire, sereine et constructive dans son environnement professionnel.','Communication','2h 30m','Intermédiaire',ARRAY['parent','avs']::public.app_role[],'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&q=80&w=900',ARRAY[]::text[],NULL,'[]'::jsonb,'pro',ARRAY['online','in-person']::public.delivery_mode[],'https://zoom.us/j/00000000003','Centre Non, Mais — Tunis')
on conflict (legacy_id) do nothing;

insert into public.training_sessions(course_id,legacy_id,session_date,session_time,capacity)
select c.id, v.legacy_id, v.session_date::date, v.session_time::time, v.capacity
from (values
('p1','p1-s1','2026-09-15','18:00',12),('p1','p1-s2','2026-09-20','10:00',10),
('p2','p2-s1','2026-09-17','18:00',15),('p3','p3-s1','2026-09-19','14:00',10)
) v(course_legacy,legacy_id,session_date,session_time,capacity)
join public.courses c on c.legacy_id=v.course_legacy
on conflict (course_id,session_date,session_time) do nothing;

-- Storage buckets for production media. Supabase Storage keeps large files out of localStorage.
insert into storage.buckets(id,name,public) values
('gallery','gallery',true),('training','training',false),('avatars','avatars',true)
on conflict(id) do update set public=excluded.public;

create policy "gallery public read" on storage.objects for select using(bucket_id='gallery');
create policy "admin gallery upload" on storage.objects for insert with check(bucket_id='gallery' and public.is_admin());
create policy "admin gallery delete" on storage.objects for delete using(bucket_id='gallery' and public.is_admin());

create policy "training authenticated read" on storage.objects for select using(bucket_id='training' and auth.uid() is not null);
create policy "admin training upload" on storage.objects for insert with check(bucket_id='training' and public.is_admin());
create policy "admin training delete" on storage.objects for delete using(bucket_id='training' and public.is_admin());

create policy "avatars authenticated read" on storage.objects for select using(bucket_id='avatars' and auth.uid() is not null);
create policy "own avatar upload" on storage.objects for insert with check(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "own avatar update" on storage.objects for update using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "own avatar delete" on storage.objects for delete using(bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text);

create or replace function public.notify_review_created() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  insert into public.notifications(user_id,type,title,message,link)
  values(new.avs_id,'review','Nouvel avis vérifié','Un parent a publié un nouvel avis sur votre profil.','/dashboard/avs');
  return new;
end $$;
drop trigger if exists review_notification on public.avs_reviews;
create trigger review_notification after insert on public.avs_reviews
for each row execute function public.notify_review_created();

create or replace function public.protect_connection_transition() returns trigger
language plpgsql security definer set search_path=public
as $$
declare r public.app_role;
begin
  select role into r from public.profiles where id=auth.uid();
  if public.is_admin() then return new; end if;
  if r='avs' and new.avs_id=auth.uid() then
    if old.status='requested' and new.status in ('accepted','rejected') then return new; end if;
    if old.status='accepted' and new.status='active' then return new; end if;
  end if;
  if r='parent' and new.parent_id=auth.uid() and new.status='ended' then return new; end if;
  raise exception 'INVALID_CONNECTION_TRANSITION';
end $$;
drop trigger if exists protect_connection_transition on public.avs_connections;
create trigger protect_connection_transition before update on public.avs_connections
for each row execute function public.protect_connection_transition();

alter table public.avs_connections add column if not exists child_name text;
create or replace function public.set_connection_child_name() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  select concat_ws(' ',first_name,last_name) into new.child_name from public.children where id=new.child_id;
  return new;
end $$;
drop trigger if exists connection_child_name on public.avs_connections;
create trigger connection_child_name before insert or update of child_id on public.avs_connections
for each row execute function public.set_connection_child_name();
