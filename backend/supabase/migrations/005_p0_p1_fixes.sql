-- ============================================================================
-- 005_p0_p1_fixes.sql
-- P0: Re-sign on legacy claim + audit log
-- P1: Lock referred_by_dex_id, block self-referrals, award referral XP
-- ============================================================================

-- P1: Lock referred_by_dex_id once set
create or replace function public.protect_profile_sensitive_columns()
returns trigger language plpgsql security definer as $$
begin
  if not public.is_admin() then
    new.xp := old.xp;
    new.role := old.role;
    if old.referred_by_dex_id is not null then
      new.referred_by_dex_id := old.referred_by_dex_id;
    end if;
  end if;
  return new;
end;
$$;

-- P0: Re-sign student_ids.signature on legacy claim + log + +50 XP
create or replace function public.claim_legacy_dex_id(p_dex_id text)
returns text language plpgsql security definer as $$
declare
  v_user_id uuid := auth.uid();
  v_clean text := upper(trim(p_dex_id));
  v_leg record;
  v_secret text := current_setting('app.settings.hmac_secret', true);
  v_sig text;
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

  v_sig := encode(hmac(v_clean || ':' || v_user_id::text, coalesce(v_secret, 'rotate-via-vault'), 'sha256'), 'hex');

  update public.legacy_dex_ids
    set claimed_by = v_user_id, claimed_at = now()
    where dex_id = v_clean;

  update public.student_ids
    set dex_id = v_clean, signature = v_sig
    where user_id = v_user_id;

  update public.profiles
    set xp = xp + 50
    where id = v_user_id;

  insert into public.audit_logs (actor_id, event_type, details)
  values (v_user_id, 'LEGACY_ID_CLAIMED', jsonb_build_object('dex_id', v_clean));

  return v_clean;
end;
$$;

-- P1: Award +25 XP to referrer on new student signup (blocking self-referral)
create or replace function public.award_referral_xp()
returns trigger language plpgsql security definer as $$
declare
  v_referrer_id uuid;
begin
  if new.referred_by_dex_id is not null then
    select user_id into v_referrer_id
    from public.student_ids
    where dex_id = upper(trim(new.referred_by_dex_id))
      and status = 'active';

    if v_referrer_id is not null and v_referrer_id <> new.id then
      update public.profiles set xp = xp + 25 where id = v_referrer_id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_award_referral_xp on public.profiles;
create trigger trg_award_referral_xp
  after insert on public.profiles
  for each row execute function public.award_referral_xp();
