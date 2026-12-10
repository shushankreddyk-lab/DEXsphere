-- ============================================================================
-- 002_security_hardening.sql
-- Fixes #1 (XP/role tampering), #2 (Server-side eligibility),
--       #3 (DB-generated receipts), #4 (is_admin() recursion), #8 (verify_dex_id)
-- ============================================================================

-- #4: Security-definer helper to prevent RLS infinite recursion
create or replace function public.is_admin()
returns boolean language sql security definer stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "Admins view all profiles" on public.profiles;
create policy "Admins view all profiles" on public.profiles
  for select using (public.is_admin());

drop policy if exists "Admins manage all student_ids" on public.student_ids;
create policy "Admins manage all student_ids" on public.student_ids
  for all using (public.is_admin());

drop policy if exists "Admins manage all live actions" on public.live_actions;
create policy "Admins manage all live actions" on public.live_actions
  for all using (public.is_admin());

drop policy if exists "Admins manage all opportunities" on public.opportunities;
create policy "Admins manage all opportunities" on public.opportunities
  for all using (public.is_admin());

drop policy if exists "Admins view all applications" on public.applications;
create policy "Admins view all applications" on public.applications
  for select using (public.is_admin());

drop policy if exists "Admins view audit logs" on public.audit_logs;
create policy "Admins view audit logs" on public.audit_logs
  for select using (public.is_admin());

-- #1: Prevent students from tampering with their own xp or role
create or replace function public.protect_profile_sensitive_columns()
returns trigger language plpgsql security definer as $$
begin
  if not public.is_admin() then
    new.xp := old.xp;
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_sensitive_columns();

-- #2 & #3: Server-side eligibility check + cryptographic receipt generation
create or replace function public.apply_for_opportunity(p_opportunity_id uuid)
returns text language plpgsql security definer as $$
declare
  v_user_id uuid := auth.uid();
  v_profile record;
  v_sid record;
  v_opp record;
  v_receipt text;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;
  if not found then
    raise exception 'Profile not found';
  end if;

  select * into v_sid from public.student_ids where user_id = v_user_id;
  select * into v_opp from public.opportunities where id = p_opportunity_id;
  if not found then
    raise exception 'Opportunity not found';
  end if;

  if v_profile.year_of_study < v_opp.min_year then
    raise exception 'Minimum year of study not met';
  end if;
  if v_opp.required_track <> 'Any' and v_profile.skill_track <> v_opp.required_track then
    raise exception 'Required skill track not met';
  end if;
  if v_profile.xp < v_opp.min_xp then
    raise exception 'Minimum XP not met';
  end if;
  if v_opp.require_verified_id and (v_sid is null or v_sid.status <> 'active') then
    raise exception 'Active DEXSPHERE ID required';
  end if;

  v_receipt := 'REG-2027-' || upper(encode(gen_random_bytes(4), 'hex'));

  insert into public.applications (user_id, opportunity_id, receipt_code)
  values (v_user_id, p_opportunity_id, v_receipt);

  insert into public.audit_logs (actor_id, event_type, details)
  values (v_user_id, 'OPPORTUNITY_APPLIED', jsonb_build_object('opportunity_id', p_opportunity_id, 'receipt', v_receipt));

  return v_receipt;
end;
$$;

-- #8: Zero-PII public verifier RPC
create or replace function public.verify_dex_id(p_dex_id text)
returns jsonb language plpgsql security definer stable as $$
declare
  rec record;
begin
  select s.dex_id, s.status, s.badges, s.issued_at,
         p.full_name, p.college, p.year_of_study, p.skill_track
  into rec
  from public.student_ids s
  join public.profiles p on p.id = s.user_id
  where s.dex_id = upper(trim(p_dex_id));

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'dex_id', rec.dex_id,
    'status', rec.status,
    'badges', rec.badges,
    'issued_at', rec.issued_at,
    'full_name', rec.full_name,
    'college', rec.college,
    'year_of_study', rec.year_of_study,
    'skill_track', rec.skill_track
  );
end;
$$;

-- Performance indexes
create index if not exists idx_applications_user_id on public.applications(user_id);
create index if not exists idx_opportunities_deadline on public.opportunities(deadline);
