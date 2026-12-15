-- Glowtics Blueprint Schema, RLS Policies, and Private Photo Storage
-- Covers Profile preferences, DailyCheckIn (nullable fields), RoutineCompletion,
-- PhotoJournal (private bucket only), ProductReaction, LabDocument (prototype),
-- InsightDismissal, ConsentRecord, and user data wipe RPC.

-- 1. Extend public.profiles with structured user-editable wellness fields
alter table public.profiles
  add column if not exists goals text[] not null default '{}',
  add column if not exists concerns text[] not null default '{}',
  add column if not exists allergies text[] not null default '{}',
  add column if not exists diet_preferences text[] not null default '{}',
  add column if not exists consents jsonb not null default '{"photo_journal": false, "ai_photo_review": false, "lab_prototype": false}'::jsonb;

-- 2. DailyCheckIn: nullable health metrics (null = not recorded, never 0)
create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  local_date date not null,
  sleep_hours numeric(4, 2) null check (sleep_hours is null or (sleep_hours >= 0 and sleep_hours <= 24)),
  water_glasses integer null check (water_glasses is null or (water_glasses >= 0 and water_glasses <= 30)),
  stress_level integer null check (stress_level is null or (stress_level >= 1 and stress_level <= 5)),
  symptom_rating integer null check (symptom_rating is null or (symptom_rating >= 0 and symptom_rating <= 3)),
  meals text[] not null default '{}',
  products_used text[] not null default '{}',
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, local_date)
);

create index if not exists idx_daily_checkins_user_date
  on public.daily_checkins (user_id, local_date desc);

drop trigger if exists on_daily_checkins_updated on public.daily_checkins;
create trigger on_daily_checkins_updated
  before update on public.daily_checkins
  for each row execute function public.handle_updated_at();

-- 3. Routine / completion tracking
create table if not exists public.routine_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  catalog_item_id text not null,
  local_date date not null,
  schedule text not null default 'daily' check (schedule in ('morning', 'evening', 'daily')),
  status text not null check (status in ('done', 'skipped')),
  completed_at timestamptz not null default now(),
  unique (user_id, catalog_item_id, local_date)
);

create index if not exists idx_routine_completions_user_date
  on public.routine_completions (user_id, local_date desc);

-- 4. Private Photo Journal metadata (never store public URLs)
create table if not exists public.photo_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('skin', 'hair')),
  private_storage_key text not null,
  consent_version text not null,
  quality_note text null,
  captured_at timestamptz not null default now(),
  deletion_status text not null default 'active' check (deletion_status in ('active', 'deleted'))
);

create index if not exists idx_photo_journal_user_captured
  on public.photo_journal (user_id, captured_at desc);

-- 5. Product & reaction journal
create table if not exists public.product_reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  ingredient_list text[] not null default '{}',
  source text not null default 'user',
  used_at date null,
  reaction text null check (reaction is null or reaction in ('none', 'mild_irritation', 'redness', 'breakout', 'itching', 'other')),
  notes text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_reactions_user_created
  on public.product_reactions (user_id, created_at desc);

-- 6. Lab Document organizer (disabled-by-default prototype; no clinical inference)
create table if not exists public.lab_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  private_key text null,
  report_date date null,
  analyte text not null,
  value text not null,
  unit text not null default '',
  printed_range text not null default '',
  verified boolean not null default false,
  ocr_uncertain boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_lab_documents_user_created
  on public.lab_documents (user_id, created_at desc);

-- 7. Insight dismissals & Consent log
create table if not exists public.insight_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  rule_version text not null,
  insight_key text not null,
  dismissed boolean not null default false,
  dismissed_at timestamptz null,
  unique (user_id, rule_version, insight_key)
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  purpose text not null check (purpose in ('photo_journal', 'ai_photo_review', 'lab_prototype')),
  consent_version text not null,
  granted boolean not null,
  updated_at timestamptz not null default now(),
  unique (user_id, purpose)
);

-- Explicit Data API grants for authenticated users
grant select, insert, update, delete on public.daily_checkins to authenticated;
grant select, insert, update, delete on public.routine_completions to authenticated;
grant select, insert, update, delete on public.photo_journal to authenticated;
grant select, insert, update, delete on public.product_reactions to authenticated;
grant select, insert, update, delete on public.lab_documents to authenticated;
grant select, insert, update, delete on public.insight_states to authenticated;
grant select, insert, update, delete on public.consent_records to authenticated;

-- Enable Row Level Security on every table
alter table public.daily_checkins enable row level security;
alter table public.routine_completions enable row level security;
alter table public.photo_journal enable row level security;
alter table public.product_reactions enable row level security;
alter table public.lab_documents enable row level security;
alter table public.insight_states enable row level security;
alter table public.consent_records enable row level security;

-- Owner-scoped RLS policies (TO authenticated + (select auth.uid()))
create policy "Users manage own daily checkins"
  on public.daily_checkins for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage own routine completions"
  on public.routine_completions for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage own photo journal"
  on public.photo_journal for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage own product reactions"
  on public.product_reactions for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage own lab documents"
  on public.lab_documents for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage own insight states"
  on public.insight_states for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage own consent records"
  on public.consent_records for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Private Supabase Storage bucket for personal photos (5 MB max, strict image types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'private-photos',
  'private-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS: users can only read/upload/update/delete objects inside `<auth.uid()>/...`
drop policy if exists "Private photos owner select" on storage.objects;
create policy "Private photos owner select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'private-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Private photos owner insert" on storage.objects;
create policy "Private photos owner insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'private-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Private photos owner update" on storage.objects;
create policy "Private photos owner update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'private-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'private-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Private photos owner delete" on storage.objects;
create policy "Private photos owner delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'private-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
