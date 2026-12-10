-- ============================================================================
-- 004_referral_engine.sql
-- Stage 1: Referral tracking, typo-proof normalization & live leaderboard
-- ============================================================================

alter table public.profiles
  add column if not exists referred_by_dex_id text;

-- Typo-proof DEX ID normalizer (0 -> O, 1 -> I, uppercase, trim)
create or replace function public.normalize_dex_id(p_raw text)
returns text language sql immutable as $$
  select replace(replace(upper(trim(p_raw)), '0', 'O'), '1', 'I');
$$;

-- Live Referral Leaderboard RPC
create or replace function public.get_referral_leaderboard(p_limit int default 10)
returns table (
  dex_id text,
  full_name text,
  college text,
  referral_count bigint
) language sql security definer stable as $$
  select
    s.dex_id,
    p.full_name,
    p.college,
    count(r.id) as referral_count
  from public.student_ids s
  join public.profiles p on p.id = s.user_id
  join public.profiles r on public.normalize_dex_id(r.referred_by_dex_id) = s.dex_id
  group by s.dex_id, p.full_name, p.college
  order by referral_count desc
  limit p_limit;
$$;
