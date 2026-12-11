-- FixTree v1 schema, policies and helper functions.
-- Run with: supabase db push   (or paste into the Supabase SQL editor)

create extension if not exists pg_trgm;

create type public.topic as enum ('coding', 'electronics');
create type public.problem_status as enum ('open', 'solved', 'hidden');
create type public.report_status as enum ('open', 'resolved', 'dismissed');

/* --------------------------------- tables --------------------------------- */

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique check (handle ~ '^[a-z0-9_-]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.problems (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 8 and 140),
  details text not null check (char_length(details) between 30 and 8000),
  topic public.topic not null,
  os text check (os is null or char_length(os) <= 60),
  board text check (board is null or char_length(board) <= 60),
  version text check (version is null or char_length(version) <= 60),
  tags text[] not null default '{}',
  status public.problem_status not null default 'open',
  is_demo boolean not null default false,
  search_vector tsvector generated always as (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(details, ''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index problems_topic_idx on public.problems (topic);
create index problems_status_idx on public.problems (status);
create index problems_search_idx on public.problems using gin (search_vector);
create index problems_title_trgm_idx on public.problems using gin (title gin_trgm_ops);

create table public.fixes (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_fix_id uuid references public.fixes (id) on delete cascade,
  title text not null check (char_length(title) between 5 and 140),
  steps text[] not null check (array_length(steps, 1) between 1 and 20),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index fixes_problem_idx on public.fixes (problem_id);
create index fixes_parent_idx on public.fixes (parent_fix_id);

create table public.fix_votes (
  fix_id uuid not null references public.fixes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  worked boolean not null,
  setup_os text check (setup_os is null or char_length(setup_os) <= 60),
  setup_board text check (setup_board is null or char_length(setup_board) <= 60),
  setup_version text check (setup_version is null or char_length(setup_version) <= 60),
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  primary key (fix_id, user_id) -- one vote per user per fix
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  problem_id uuid references public.problems (id) on delete cascade,
  fix_id uuid references public.fixes (id) on delete cascade,
  reason text not null check (reason in ('spam', 'dangerous', 'illegal', 'abuse', 'wrong', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  constraint reports_one_target
    check ((problem_id is not null)::int + (fix_id is not null)::int = 1)
);

create index reports_status_idx on public.reports (status);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

/* -------------------------------- functions ------------------------------- */

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger problems_touch_updated_at
  before update on public.problems
  for each row execute function public.touch_updated_at();

-- Only an admin can change a role. A user can still edit their own profile.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  new.id := old.id;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Fixed window rate limit. Returns true when the action is allowed.
create or replace function public.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bucket timestamptz;
  v_count int;
begin
  if auth.uid() is null then
    return false;
  end if;
  if p_limit <= 0 or p_window_seconds <= 0 then
    return false;
  end if;

  v_bucket := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits (key, window_start, count)
  values (p_key, v_bucket, 1)
  on conflict (key, window_start)
    do update set count = public.rate_limits.count + 1
  returning count into v_count;

  delete from public.rate_limits where window_start < now() - interval '1 day';

  return v_count <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, int, int) from public, anon;
grant execute on function public.check_rate_limit(text, int, int) to authenticated;

-- A profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_handle text;
  v_name text;
begin
  v_handle := lower(coalesce(
    new.raw_user_meta_data ->> 'user_name',
    new.raw_user_meta_data ->> 'preferred_username',
    split_part(coalesce(new.email, ''), '@', 1),
    'user'
  ));
  v_handle := regexp_replace(v_handle, '[^a-z0-9_-]', '', 'g');
  if char_length(v_handle) < 3 then
    v_handle := 'user-' || substr(new.id::text, 1, 6);
  end if;

  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    v_handle
  );

  begin
    insert into public.profiles (id, handle, display_name, avatar_url)
    values (new.id, v_handle, left(v_name, 60), new.raw_user_meta_data ->> 'avatar_url')
    on conflict (id) do nothing;
  exception when unique_violation then
    insert into public.profiles (id, handle, display_name, avatar_url)
    values (new.id, left(v_handle, 20) || '-' || substr(new.id::text, 1, 6), left(v_name, 60), new.raw_user_meta_data ->> 'avatar_url')
    on conflict (id) do nothing;
  end;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* ------------------------------ row level security ------------------------ */

alter table public.profiles enable row level security;
alter table public.problems enable row level security;
alter table public.fixes enable row level security;
alter table public.fix_votes enable row level security;
alter table public.reports enable row level security;
alter table public.rate_limits enable row level security;

-- profiles: public read, self update, no self role change (trigger)
create policy "profiles are public"
  on public.profiles for select using (true);

create policy "users insert their own profile"
  on public.profiles for insert with check (id = auth.uid());

create policy "users update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- problems: everyone reads visible problems
create policy "visible problems are public"
  on public.problems for select
  using (status <> 'hidden' or public.is_admin());

create policy "signed in users post problems"
  on public.problems for insert
  with check (author_id = auth.uid());

create policy "authors and admins update problems"
  on public.problems for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

create policy "authors and admins delete problems"
  on public.problems for delete
  using (author_id = auth.uid() or public.is_admin());

-- fixes: visible when the problem is visible
create policy "fixes of visible problems are public"
  on public.fixes for select
  using (
    exists (
      select 1 from public.problems p
      where p.id = problem_id and (p.status <> 'hidden' or public.is_admin())
    )
  );

create policy "signed in users add fixes"
  on public.fixes for insert
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.problems p
      where p.id = problem_id and p.status <> 'hidden'
    )
  );

create policy "authors and admins update fixes"
  on public.fixes for update
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());

create policy "authors and admins delete fixes"
  on public.fixes for delete
  using (author_id = auth.uid() or public.is_admin());

-- votes: public read for ranking, own write only
create policy "votes are public"
  on public.fix_votes for select using (true);

create policy "users insert their own vote"
  on public.fix_votes for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.fixes f
      join public.problems p on p.id = f.problem_id
      where f.id = fix_id and p.status <> 'hidden'
    )
  );

create policy "users update their own vote"
  on public.fix_votes for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "users delete their own vote"
  on public.fix_votes for delete
  using (user_id = auth.uid());

-- reports: the reporter and admins can read
create policy "reporters and admins read reports"
  on public.reports for select
  using (reporter_id = auth.uid() or public.is_admin());

create policy "signed in users send reports"
  on public.reports for insert
  with check (reporter_id = auth.uid());

create policy "admins update reports"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "admins delete reports"
  on public.reports for delete
  using (public.is_admin());

-- rate_limits has RLS and no policies: only the security definer function writes it.
