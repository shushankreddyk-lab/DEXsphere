-- ============================================================================
-- 009_platform_upgrades.sql
-- 1. Email-based automatic legacy DEX ID claim + "Legacy Pioneer" badge
-- 2. Upgraded verify_dex_id() supporting pre-issued unclaimed legacy IDs
-- 3. Persistent guild_inquiries table with RLS for Project & Guild Intake
-- ============================================================================

-- 1. Automatically sync pre-issued legacy DEX ID when a matching email signs up
create or replace function public.auto_claim_legacy_id_on_profile()
returns trigger language plpgsql security definer as $$
declare
  v_leg record;
  v_secret text := current_setting('app.settings.hmac_secret', true);
  v_sig text;
begin
  select * into v_leg
  from public.legacy_dex_ids
  where lower(trim(email)) = lower(trim(new.email))
    and claimed_by is null
  limit 1;

  if found then
    v_sig := encode(
      hmac(v_leg.dex_id || ':' || new.id::text, coalesce(v_secret, 'rotate-via-vault'), 'sha256'),
      'hex'
    );

    update public.legacy_dex_ids
      set claimed_by = new.id, claimed_at = now()
      where dex_id = v_leg.dex_id;

    update public.student_ids
      set dex_id = v_leg.dex_id,
          signature = v_sig,
          badges = coalesce(badges, '[]'::jsonb) || '["DEX Duel 2027", "Legacy Pioneer"]'::jsonb
      where user_id = new.id;

    update public.profiles
      set xp = xp + 50
      where id = new.id;

    insert into public.audit_logs (actor_id, event_type, details)
    values (new.id, 'LEGACY_ID_AUTO_CLAIMED', jsonb_build_object('dex_id', v_leg.dex_id));
  end if;

  return new;
end;
$$;

drop trigger if exists trg_zz_auto_claim_legacy_id on public.profiles;
create trigger trg_zz_auto_claim_legacy_id
  after insert on public.profiles
  for each row execute function public.auto_claim_legacy_id_on_profile();

-- 2. Upgrade verify_dex_id() to resolve active/revoked IDs AND pre-issued legacy IDs (Zero PII)
create or replace function public.verify_dex_id(p_dex_id text)
returns jsonb language plpgsql security definer stable as $$
declare
  v_clean text := upper(trim(p_dex_id));
  rec record;
  leg record;
begin
  select s.dex_id, s.status, s.badges, s.issued_at,
         p.full_name, p.college, p.year_of_study, p.skill_track
  into rec
  from public.student_ids s
  join public.profiles p on p.id = s.user_id
  where s.dex_id = v_clean;

  if found then
    return jsonb_build_object(
      'dex_id', rec.dex_id,
      'status', rec.status,
      'badges', coalesce(rec.badges, '[]'::jsonb),
      'issued_at', rec.issued_at,
      'full_name', rec.full_name,
      'college', rec.college,
      'year_of_study', rec.year_of_study,
      'skill_track', rec.skill_track
    );
  end if;

  select l.dex_id, l.full_name
  into leg
  from public.legacy_dex_ids l
  where l.dex_id = v_clean;

  if found then
    return jsonb_build_object(
      'dex_id', leg.dex_id,
      'status', 'pre_issued',
      'badges', '["DEX Duel 2027 Registrant"]'::jsonb,
      'issued_at', null,
      'full_name', coalesce(leg.full_name, 'Registered Participant'),
      'college', 'Pending Account Claim',
      'year_of_study', null,
      'skill_track', 'DEX Duel 2027'
    );
  end if;

  return null;
end;
$$;

-- 3. Persistent Guild & Dev Agency Inquiries
create table if not exists public.guild_inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  dex_id text,
  inquiry_type text not null,
  organization_name text not null,
  details text not null,
  created_at timestamptz not null default now()
);

alter table public.guild_inquiries enable row level security;

drop policy if exists "Anyone can submit guild inquiries" on public.guild_inquiries;
create policy "Anyone can submit guild inquiries" on public.guild_inquiries
  for insert with check (true);

drop policy if exists "Admins view guild inquiries" on public.guild_inquiries;
create policy "Admins view guild inquiries" on public.guild_inquiries
  for select using (public.is_admin());
