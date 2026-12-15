-- GlowTics Supabase Database Schema & Row Level Security
-- Creates user profile/state storage, analysis report history, triggers, and strict RLS policies.

-- Default empty application state matching frontend AppData
create or replace function public.default_app_data(user_name text default '')
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'user', jsonb_build_object(
      'name', coalesce(user_name, ''),
      'memberSince', to_char(now(), 'FMMonth YYYY'),
      'streak', 0
    ),
    'analysisResults', jsonb_build_object(
      'skinAnalysis', null,
      'hairAnalysis', null,
      'lastAnalyzedAt', null,
      'skinAnswers', '[]'::jsonb,
      'hairAnswers', '[]'::jsonb
    ),
    'nutritionLog', jsonb_build_object(
      'breakfast', '[]'::jsonb,
      'lunch', '[]'::jsonb,
      'dinner', '[]'::jsonb,
      'snacks', '[]'::jsonb
    ),
    'nutritionInsights', null,
    'reports', jsonb_build_object(
      'glowScoreHistory', '[]'::jsonb,
      'triggerHistory', '[]'::jsonb,
      'productLog', '[]'::jsonb,
      'savedReports', '[]'::jsonb
    ),
    'products', '[]'::jsonb,
    'dailyLog', jsonb_build_object(
      'sleep', 7,
      'stress', 2,
      'water', 4,
      'food', '[]'::jsonb,
      'productsUsed', '[]'::jsonb
    ),
    'activity', '[]'::jsonb,
    'achievements', '[]'::jsonb,
    'logDays', '[]'::jsonb
  );
$$;

-- User profiles & synced application state
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  app_data jsonb not null default public.default_app_data(''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Structured diagnostic scan history (for querying & analytics in Supabase)
create table if not exists public.analysis_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  analysis_type text not null check (analysis_type in ('skin', 'hair', 'blood')),
  blood_target text,
  glow_score integer,
  skin_score integer,
  hair_score integer,
  nutrition_score integer,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_analysis_reports_user_created
  on public.analysis_reports (user_id, created_at desc);

-- Keep updated_at current automatically
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_profiles_updated on public.profiles;
create trigger on_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Automatically provision a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  display_name text;
begin
  display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'User'
  );
  insert into public.profiles (id, name, email, app_data)
  values (
    new.id,
    display_name,
    coalesce(new.email, ''),
    public.default_app_data(display_name)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Grant Data API table access explicitly to authenticated users
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.analysis_reports to authenticated;

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.analysis_reports enable row level security;

-- RLS Policies for profiles (strictly scoped to owner)
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- RLS Policies for analysis_reports (strictly scoped to owner)
drop policy if exists "Users can view their own analysis reports" on public.analysis_reports;
create policy "Users can view their own analysis reports"
  on public.analysis_reports for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own analysis reports" on public.analysis_reports;
create policy "Users can insert their own analysis reports"
  on public.analysis_reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own analysis reports" on public.analysis_reports;
create policy "Users can delete their own analysis reports"
  on public.analysis_reports for delete
  to authenticated
  using ((select auth.uid()) = user_id);
