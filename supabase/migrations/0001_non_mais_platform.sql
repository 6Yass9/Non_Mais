-- Non, Mais production foundation
-- Run this migration in Supabase SQL Editor or with Supabase CLI.
create extension if not exists pgcrypto;

create type public.app_role as enum ('parent','avs','user','admin');
create type public.connection_status as enum ('suggested','requested','accepted','active','completed','ended','rejected');
create type public.post_category as enum ('experience','question','educational','announcement');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  first_name text,
  last_name text,
  name text,
  phone text,
  role public.app_role not null default 'user',
  level text,
  zone text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  birth_date date,
  school text,
  grade text,
  support_needs text,
  need_types text[] not null default '{}',
  support_level text,
  languages text[] not null default '{}',
  max_distance_km numeric default 15,
  zone text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now()
);

create table public.avs_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  bio text not null default '',
  zone text not null default '',
  latitude double precision,
  longitude double precision,
  specializations text[] not null default '{}',
  experience_years integer not null default 0 check (experience_years >= 0),
  age_groups text[] not null default '{}',
  languages text[] not null default '{}',
  availability text not null default '',
  certifications text[] not null default '{}',
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.avs_connections (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  avs_id uuid not null references public.profiles(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  status public.connection_status not null default 'requested',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  unique(parent_id, avs_id, child_id)
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_role public.app_role not null,
  title text,
  content text not null check (char_length(content) between 1 and 10000),
  category public.post_category not null default 'experience',
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_role public.app_role not null,
  content text not null check (char_length(content) between 1 and 3000),
  created_at timestamptz not null default now()
);

create table public.community_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(post_id,user_id)
);

create table public.avs_reviews (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid unique not null references public.avs_connections(id) on delete cascade,
  parent_id uuid not null references public.profiles(id) on delete cascade,
  avs_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  comment text not null check (char_length(comment) between 1 and 3000),
  parent_name text,
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

create index children_parent_idx on public.children(parent_id);
create index avs_profiles_user_idx on public.avs_profiles(user_id);
create index avs_connections_parent_idx on public.avs_connections(parent_id);
create index avs_connections_avs_idx on public.avs_connections(avs_id);
create index community_posts_created_idx on public.community_posts(created_at desc);
create index community_comments_post_idx on public.community_comments(post_id);
create index reviews_avs_idx on public.avs_reviews(avs_id);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public
as $$
declare requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role','user');
  if requested_role not in ('parent','user') then requested_role := 'user'; end if;
  insert into public.profiles(id,email,first_name,last_name,name,phone,role)
  values(new.id,new.email,new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name',
         concat_ws(' ',new.raw_user_meta_data->>'first_name',new.raw_user_meta_data->>'last_name'),
         new.raw_user_meta_data->>'phone',requested_role::public.app_role)
  on conflict(id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.protect_avs_verification() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() then new.verified := old.verified; end if;
  return new;
end $$;
create trigger protect_avs_verification before update on public.avs_profiles
for each row execute procedure public.protect_avs_verification();

alter table public.profiles enable row level security;
alter table public.children enable row level security;
alter table public.avs_profiles enable row level security;
alter table public.avs_connections enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_reactions enable row level security;
alter table public.avs_reviews enable row level security;


create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path=public
as $$
begin
  if not public.is_admin() then new.role := old.role; new.level := old.level; end if;
  return new;
end $$;
create trigger protect_profile_role before update on public.profiles
for each row execute procedure public.protect_profile_role();

create policy "profiles own or admin read" on public.profiles for select using (id=auth.uid() or public.is_admin());
create policy "profiles own update" on public.profiles for update using (id=auth.uid()) with check (id=auth.uid());
create policy "admin profiles all" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

create policy "children parent read" on public.children for select using (parent_id=auth.uid() or public.is_admin());
create policy "children parent insert" on public.children for insert with check (parent_id=auth.uid());
create policy "children parent update" on public.children for update using (parent_id=auth.uid()) with check (parent_id=auth.uid());
create policy "children parent delete" on public.children for delete using (parent_id=auth.uid() or public.is_admin());

create policy "verified avs profiles readable" on public.avs_profiles for select using (verified=true or user_id=auth.uid() or public.is_admin());
create policy "avs own profile insert" on public.avs_profiles for insert with check (user_id=auth.uid() or public.is_admin());
create policy "avs own profile update" on public.avs_profiles for update using (user_id=auth.uid() or public.is_admin()) with check (user_id=auth.uid() or public.is_admin());
create policy "admin avs all" on public.avs_profiles for all using (public.is_admin()) with check (public.is_admin());

create policy "connections participant read" on public.avs_connections for select using (parent_id=auth.uid() or avs_id=auth.uid() or public.is_admin());
create policy "parent request connection" on public.avs_connections for insert with check (
  parent_id=auth.uid() and exists(select 1 from public.children c where c.id=child_id and c.parent_id=auth.uid())
);
create policy "avs accept connection" on public.avs_connections for update using (avs_id=auth.uid() or parent_id=auth.uid() or public.is_admin()) with check (avs_id=auth.uid() or parent_id=auth.uid() or public.is_admin());

create policy "feed readable by authenticated" on public.community_posts for select using (auth.uid() is not null);
create policy "parents and admin create posts" on public.community_posts for insert with check (
  author_id=auth.uid() and (author_role='parent' or public.is_admin())
);
create policy "author/admin delete posts" on public.community_posts for delete using (author_id=auth.uid() or public.is_admin());
create policy "admin update posts" on public.community_posts for update using (public.is_admin()) with check (public.is_admin());

create policy "comments readable" on public.community_comments for select using (auth.uid() is not null);
create policy "parents/admin comment" on public.community_comments for insert with check (
  author_id=auth.uid() and (author_role='parent' or public.is_admin())
);
create policy "author/admin delete comments" on public.community_comments for delete using (author_id=auth.uid() or public.is_admin());

create policy "reactions readable" on public.community_reactions for select using (auth.uid() is not null);
create policy "parents/admin react" on public.community_reactions for insert with check (user_id=auth.uid() and (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='parent') or public.is_admin()));
create policy "own reaction delete" on public.community_reactions for delete using (user_id=auth.uid() or public.is_admin());

create policy "reviews readable" on public.avs_reviews for select using (auth.uid() is not null);
create policy "eligible parent review" on public.avs_reviews for insert with check (
  parent_id=auth.uid()
  and exists(
    select 1 from public.avs_connections c
    where c.id=connection_id and c.parent_id=auth.uid() and c.avs_id=avs_id
      and c.status='active' and c.started_at is not null
      and c.started_at <= now() - interval '7 days'
  )
);
create policy "review author/admin delete" on public.avs_reviews for delete using (parent_id=auth.uid() or public.is_admin());

-- Realtime for the community feed. Enable only if you want live updates.
alter publication supabase_realtime add table public.community_posts;
alter publication supabase_realtime add table public.community_comments;
