-- ============================================================================
-- 006_teammate_pairing.sql
-- Product 10/10: Teammate & Project-Pairing tables + RLS
-- ============================================================================

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  needed_track text not null default 'Any',
  min_year int not null default 1 check (min_year between 1 and 4),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.team_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  message text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (project_id, requester_id)
);

alter table public.projects enable row level security;
alter table public.team_requests enable row level security;

create policy "Public reads open projects" on public.projects
  for select using (true);

create policy "Authenticated users create own projects" on public.projects
  for insert with check (auth.uid() = owner_id);

create policy "Owners update own projects" on public.projects
  for update using (auth.uid() = owner_id);

create policy "Users view own or owned-project team requests" on public.team_requests
  for select using (
    auth.uid() = requester_id
    or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid())
  );

create policy "Users send team requests" on public.team_requests
  for insert with check (auth.uid() = requester_id);

create policy "Project owners update team request status" on public.team_requests
  for update using (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid())
  );
