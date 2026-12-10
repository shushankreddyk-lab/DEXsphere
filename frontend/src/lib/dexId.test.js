import { describe, it, expect } from 'vitest';

const DEX_ID_REGEX = /^DEX[A-Z0-9]{8}$/;

function isValidDexId(raw) {
  return DEX_ID_REGEX.test(String(raw ?? '').trim().toUpperCase());
}

describe('DEXSPHERE ID validation', () => {
  it('accepts valid newly minted DEX IDs', () => {
    expect(isValidDexId('DEXU385K3PB')).toBe(true);
    expect(isValidDexId('DEX2WKAPWEN')).toBe(true);
  });

  it('accepts valid legacy Unstop DEX IDs containing 0 and 1', () => {
    expect(isValidDexId('DEXURUV7074')).toBe(true);
    expect(isValidDexId('DEXU0197QPE')).toBe(true);
  });

  it('normalizes lowercase and whitespace', () => {
    expect(isValidDexId('  dexu385k3pb  ')).toBe(true);
  });

  it('rejects invalid lengths and prefixes', () => {
    expect(isValidDexId('DEX123')).toBe(false);
    expect(isValidDexId('ABC12345678')).toBe(false);
    expect(isValidDexId('DEX123456789')).toBe(false);
    expect(isValidDexId('')).toBe(false);
  });
});
