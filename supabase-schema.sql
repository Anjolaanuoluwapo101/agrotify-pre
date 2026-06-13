-- =============================================================================
-- Agrotify — Complete Supabase Schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- =============================================================================

-- 0. Extensions
-- =============================================================================
create extension if not exists "pgcrypto" with schema extensions;

-- 1. Profiles (links to auth.users)
-- =============================================================================
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  role       text not null check (role in ('farmer', 'expert', 'admin')),
  region     text not null,
  avatar_url text
);

alter table public.profiles enable row level security;

-- Auto-create profile on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name, role, region)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', 'Farmer'),
    coalesce(new.raw_user_meta_data ->> 'role', 'farmer'),
    coalesce(new.raw_user_meta_data ->> 'region', 'Unknown')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS: users read own profile; admins read all
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 2. Scans
-- =============================================================================
create table if not exists public.scans (
  id            uuid primary key default gen_random_uuid(),
  farmer_id     uuid not null references public.profiles(id) on delete cascade,
  crop          text not null check (crop in ('Cassava', 'Maize', 'Tomato', 'Rice', 'Yam')),
  image_url     text,
  image_color   text not null default '#2E6F40',
  gps_lat       double precision not null,
  gps_lng       double precision not null,
  predictions   jsonb not null default '[]'::jsonb,
  top_confidence double precision not null default 0,
  diagnosis     text not null,
  severity      text not null check (severity in ('low', 'moderate', 'high', 'critical')),
  sync_status   text not null default 'queued' check (sync_status in ('queued', 'syncing', 'synced', 'failed')),
  status        text not null default 'diagnosed' check (status in ('diagnosed', 'needs_review', 'resolved')),
  expert_notes  text,
  captured_at   timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

-- Index for fast queries by farmer
create index if not exists idx_scans_farmer on public.scans(farmer_id);
create index if not exists idx_scans_created on public.scans(created_at desc);

alter table public.scans enable row level security;

-- RLS: farmers CRUD own scans; experts/admins read all
create policy "Farmers can insert own scans"
  on public.scans for insert
  with check (auth.uid() = farmer_id);

create policy "Farmers can view own scans"
  on public.scans for select
  using (auth.uid() = farmer_id);

create policy "Experts and admins can view all scans"
  on public.scans for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('expert', 'admin')
    )
  );

create policy "Farmers can update own scans"
  on public.scans for update
  using (auth.uid() = farmer_id);

create policy "Experts can update any scan (add notes, change status)"
  on public.scans for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'expert'
    )
  );

-- 3. Alerts
-- =============================================================================
create table if not exists public.alerts (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  region     text not null,
  severity   text not null check (severity in ('low', 'moderate', 'high', 'critical')),
  message    text not null,
  predicted  boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.alerts enable row level security;

-- All authenticated users can read alerts
create policy "Authenticated users can view alerts"
  on public.alerts for select
  using (auth.role() = 'authenticated');

-- 4. Treatments
-- =============================================================================
create table if not exists public.treatments (
  id        uuid primary key default gen_random_uuid(),
  disease   text not null,
  crop      text not null check (crop in ('Cassava', 'Maize', 'Tomato', 'Rice', 'Yam')),
  steps     text[] not null default '{}'::text[],
  inputs    text[] not null default '{}'::text[],
  cost_ngn  double precision not null default 0
);

alter table public.treatments enable row level security;

create policy "Authenticated users can view treatments"
  on public.treatments for select
  using (auth.role() = 'authenticated');

-- 5. Region Stats
-- =============================================================================
create table if not exists public.region_stats (
  id         uuid primary key default gen_random_uuid(),
  region     text not null unique,
  cases      integer not null default 0,
  trend      double precision not null default 0,
  top_disease text not null,
  risk_score double precision not null default 0 check (risk_score between 0 and 100)
);

alter table public.region_stats enable row level security;

create policy "Authenticated users can view region stats"
  on public.region_stats for select
  using (auth.role() = 'authenticated');

-- 6. Storage: scan-images bucket
-- =============================================================================
-- Run this in the Dashboard SQL Editor OR create via Storage UI
insert into storage.buckets (id, name, public)
values ('scan-images', 'scan-images', false)
on conflict (id) do nothing;

-- Allow authenticated users to upload images
create policy "Authenticated users can upload images"
  on storage.objects for insert
  with check (
    bucket_id = 'scan-images'
    and auth.role() = 'authenticated'
  );

-- Allow users to read images they uploaded; experts/admins read all
create policy "Users can read own images"
  on storage.objects for select
  using (
    bucket_id = 'scan-images'
    and (auth.uid() = (storage.foldername(name))[1]::uuid
      or exists (
        select 1 from public.profiles
        where id = auth.uid() and role in ('expert', 'admin')
      ))
  );
