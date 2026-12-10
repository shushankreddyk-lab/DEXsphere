-- ============================================================================
-- 003_legacy_ids.sql
-- Stage 0: Legacy 127 Unstop DEX IDs import & claim workflow
-- ============================================================================

create table if not exists public.legacy_dex_ids (
  dex_id text primary key,
  full_name text,
  email text,
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz
);

alter table public.legacy_dex_ids enable row level security;

create policy "Admins manage legacy_dex_ids" on public.legacy_dex_ids
  for all using (public.is_admin());

create policy "Users view own claimed legacy_dex_id" on public.legacy_dex_ids
  for select using (auth.uid() = claimed_by);

-- Claim a pre-issued legacy DEX ID
create or replace function public.claim_legacy_dex_id(p_dex_id text)
returns text language plpgsql security definer as $$
declare
  v_user_id uuid := auth.uid();
  v_clean text := upper(trim(p_dex_id));
  v_leg record;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_leg from public.legacy_dex_ids where dex_id = v_clean;
  if not found then
    raise exception 'Legacy DEX ID not found';
  end if;
  if v_leg.claimed_by is not null and v_leg.claimed_by <> v_user_id then
    raise exception 'This DEX ID has already been claimed';
  end if;

  update public.legacy_dex_ids
    set claimed_by = v_user_id, claimed_at = now()
    where dex_id = v_clean;

  update public.student_ids
    set dex_id = v_clean
    where user_id = v_user_id;

  return v_clean;
end;
$$;
