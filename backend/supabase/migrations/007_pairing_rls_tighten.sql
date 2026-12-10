-- ============================================================================
-- 007_pairing_rls_tighten.sql
-- Tighten projects SELECT RLS and team_requests INSERT RLS
-- ============================================================================

drop policy if exists "Public reads open projects" on public.projects;
create policy "Public reads open projects" on public.projects
  for select using (status = 'open' or auth.uid() = owner_id);

drop policy if exists "Users send team requests" on public.team_requests;
create policy "Users send team requests" on public.team_requests
  for insert with check (
    auth.uid() = requester_id
    and status = 'pending'
    and exists (
      select 1 from public.projects p
      where p.id = project_id
        and p.status = 'open'
        and p.owner_id <> auth.uid()
    )
  );
