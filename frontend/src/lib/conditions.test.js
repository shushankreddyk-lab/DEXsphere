import { describe, it, expect } from 'vitest';
import { evaluateOpportunity } from './conditions';

describe('evaluateOpportunity deterministic condition engine', () => {
  const baseOpp = {
    min_year: 2,
    required_track: 'AI & ML',
    min_xp: 100,
    require_verified_id: true,
  };

  const baseProfile = {
    year_of_study: 3,
    skill_track: 'AI & ML',
    xp: 150,
  };

  it('unlocks registration when all 4 conditions pass', () => {
    const res = evaluateOpportunity(baseOpp, baseProfile, { status: 'active' });
    expect(res.eligible).toBe(true);
    expect(res.checks.every((c) => c.passed)).toBe(true);
  });

  it('blocks registration when year_of_study is below min_year', () => {
    const res = evaluateOpportunity(baseOpp, { ...baseProfile, year_of_study: 1 }, { status: 'active' });
    expect(res.eligible).toBe(false);
    expect(res.checks.find((c) => c.key === 'year').passed).toBe(false);
  });

  it('blocks registration when skill_track mismatches unless required_track is Any', () => {
    const failRes = evaluateOpportunity(baseOpp, { ...baseProfile, skill_track: 'Cyber' }, { status: 'active' });
    expect(failRes.eligible).toBe(false);

    const anyRes = evaluateOpportunity({ ...baseOpp, required_track: 'Any' }, { ...baseProfile, skill_track: 'Cyber' }, { status: 'active' });
    expect(anyRes.eligible).toBe(true);
  });

  it('blocks registration when XP is below threshold or DEX ID is revoked', () => {
    const lowXp = evaluateOpportunity(baseOpp, { ...baseProfile, xp: 50 }, { status: 'active' });
    expect(lowXp.eligible).toBe(false);

    const revokedId = evaluateOpportunity(baseOpp, baseProfile, { status: 'revoked' });
    expect(revokedId.eligible).toBe(false);
  });
});
