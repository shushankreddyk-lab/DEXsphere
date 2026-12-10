/**
 * Deterministic Eligibility Condition Engine
 * Evaluates an opportunity's requirements against a student's live profile & ID status.
 */
export function evaluateOpportunity(opportunity, profile, studentId) {
  const checks = [];

  // 1. Minimum Year of Study
  const minYear = opportunity.min_year ?? 0;
  const studentYear = profile?.year_of_study ?? 0;
  checks.push({
    key: 'year',
    label: 'Year of Study',
    required: minYear === 0 ? 'Any Year' : `${minYear}+ Year`,
    actual: studentYear ? `Year ${studentYear}` : 'N/A',
    passed: studentYear >= minYear,
  });

  // 2. Required Skill Track
  const reqTrack = opportunity.required_track ?? 'Any';
  const studentTrack = profile?.skill_track ?? 'N/A';
  checks.push({
    key: 'track',
    label: 'Skill Track',
    required: reqTrack,
    actual: studentTrack,
    passed: reqTrack === 'Any' || studentTrack === reqTrack,
  });

  // 3. Minimum XP Threshold
  const minXp = opportunity.min_xp ?? 0;
  const studentXp = profile?.xp ?? 0;
  checks.push({
    key: 'xp',
    label: 'Minimum XP',
    required: `${minXp} XP`,
    actual: `${studentXp} XP`,
    passed: studentXp >= minXp,
  });

  // 4. Verified DEXSPHERE ID
  const requireId = opportunity.require_verified_id ?? true;
  const idStatus = studentId?.status ?? 'none';
  checks.push({
    key: 'id',
    label: 'DEXSPHERE ID',
    required: requireId ? 'Active' : 'Optional',
    actual: idStatus === 'active' ? 'Active' : idStatus === 'revoked' ? 'Revoked' : 'None',
    passed: !requireId || idStatus === 'active',
  });

  const eligible = checks.every((c) => c.passed);

  return { eligible, checks };
}
