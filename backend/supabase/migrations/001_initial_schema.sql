-- ============================================================================
-- DEXSPHERE Master Database Schema & Cryptographic Triggers
-- ============================================================================

-- 1. Enable cryptographic primitives
create extension if not exists pgcrypto;

-- 2. User Profiles (Strict role constraint + E2EE contact ciphertext)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  college text not null,
  year_of_study int not null check (year_of_study between 1 and 4),
  skill_track text not null check (skill_track in ('AI & ML', 'Full-Stack', 'Cloud', 'Cyber')),
  role text not null default 'student' check (role in ('student', 'admin')),
  xp int not null default 100 check (xp >= 0),
  encrypted_contact_iv text not null,
  encrypted_contact_cipher text not null,
  failed_login_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

-- 3. Cryptographic Student IDs
create table if not exists public.student_ids (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  dex_id text unique not null,
  signature text not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  badges jsonb not null default '[]'::jsonb,
  issued_at timestamptz not null default now()
);

-- 4. Admin Live Actions
create table if not exists public.live_actions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null check (status in ('LIVE NOW', 'URGENT', 'UPDATE')),
  description text not null,
  action_url text not null,
  is_active boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 5. Opportunities & Eligibility Conditions
create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Competition', 'Hackathon', 'Internship', 'Workshop')),
  description text not null default '',
  deadline date not null,
  apply_url text not null,
  min_year int not null default 0,
  required_track text not null default 'Any',
  min_xp int not null default 0,
  require_verified_id boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Opportunity Applications & Cryptographic Receipts
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  receipt_code text unique not null,
  created_at timestamptz not null default now(),
  unique (user_id, opportunity_id)
);

-- 7. Immutable Security Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Collision-safe DEX + 8-char generator (excludes 0, O, 1, I, L)
-- ============================================================================
create or replace function public.generate_dex_id()
returns text language plpgsql as $$
declare
  chars constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  chars_len constant int := length(chars);
  rand_bytes bytea;
  new_id text;
  i int;
begin
  loop
    rand_bytes := gen_random_bytes(8);
    new_id := 'DEX';
    for i in 0..7 loop
      new_id := new_id || substr(chars, (get_byte(rand_bytes, i) % chars_len) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.student_ids where dex_id = new_id);
  end loop;
  return new_id;
end;
$$;

-- ============================================================================
-- Enable Row-Level Security on all tables
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.student_ids enable row level security;
alter table public.live_actions enable row level security;
alter table public.opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.audit_logs enable row level security;

-- ============================================================================
-- Core RLS Policies
-- ============================================================================

-- Profiles
create policy "Users view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users insert own student profile" on public.profiles
  for insert with check (auth.uid() = id and role = 'student');

create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = 'student');

create policy "Admins view all profiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Student IDs
create policy "Users view own student_id" on public.student_ids
  for select using (auth.uid() = user_id);

create policy "Admins manage all student_ids" on public.student_ids
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Live Actions
create policy "Public reads active live actions" on public.live_actions
  for select using (is_active = true);

create policy "Admins manage all live actions" on public.live_actions
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Opportunities
create policy "Public reads opportunities" on public.opportunities
  for select using (true);

create policy "Admins manage all opportunities" on public.opportunities
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Applications
create policy "Users view own applications" on public.applications
  for select using (auth.uid() = user_id);

create policy "Users insert own applications" on public.applications
  for insert with check (auth.uid() = user_id);

create policy "Admins view all applications" on public.applications
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Audit Logs
create policy "Admins view audit logs" on public.audit_logs
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- ============================================================================
-- Automatic Cryptographic Student ID Minting Trigger (HMAC-SHA256)
-- ============================================================================
create or replace function public.mint_student_id_on_profile()
returns trigger language plpgsql security definer as $$
declare
  new_dex_id text;
  signing_secret text := coalesce(current_setting('app.settings.hmac_secret', true), 'dexsphere-dev-hmac-secret');
  sig text;
begin
  if new.role = 'student' then
    new_dex_id := public.generate_dex_id();
    sig := encode(hmac(new_dex_id || ':' || new.id::text, signing_secret, 'sha256'), 'hex');
    insert into public.student_ids (user_id, dex_id, signature, status)
    values (new.id, new_dex_id, sig, 'active');

    insert into public.audit_logs (actor_id, event_type, details)
    values (new.id, 'STUDENT_ID_MINTED', jsonb_build_object('dex_id', new_dex_id));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_mint_student_id on public.profiles;
create trigger trg_mint_student_id
  after insert on public.profiles
  for each row execute function public.mint_student_id_on_profile();

-- ============================================================================
-- Automatic +25 XP Award on Opportunity Application
-- ============================================================================
create or replace function public.award_xp_on_application()
returns trigger language plpgsql security definer as $$
begin
  update public.profiles set xp = xp + 25 where id = new.user_id;
  return new;
end;
$$;

drop trigger if exists trg_award_xp_on_application on public.applications;
create trigger trg_award_xp_on_application
  after insert on public.applications
  for each row execute function public.award_xp_on_application();
