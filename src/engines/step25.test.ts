import { describe, it, expect } from 'vitest';
import { t, type Lang } from '../i18n';
import { analyzeShield } from './shield/shield';

// Step 25 — E2E #9 findings: B7 (ack warning names 229), N1 (rail
// whole-icon fit), N2 (bottom-nav active pill), N3 (Listen 2-min cap),
// N4 (MicTest honest copy + Retry button), N5 (Shield English
// recovery-scam patterns).

const LANGS: Lang[] = ['en', 'hi', 'hg'];
const NEW_KEYS = [
  'listenTimeoutTitle', 'listenTimeoutBody',
  'micTestSilentTitle', 'micTestSilentBody', 'micTestAbortedBody', 'micTestOtherError',
] as const;

describe('step 25 i18n parity', () => {
  it('every new key resolves in all three locales', () => {
    for (const key of NEW_KEYS) {
      for (const lang of LANGS) {
        const v = t(lang, key);
        expect(v, `${key} in ${lang}`).not.toBe(key);
        expect(v.trim().length, `${key} in ${lang}`).toBeGreaterThan(0);
      }
    }
  });
  it('the mic-test silent copy never claims the test is still listening', () => {
    for (const lang of LANGS) {
      expect(t(lang, 'micTestSilentTitle')).not.toMatch(/still listening|abhi bhi sun/i);
      expect(t(lang, 'micTestSilentBody')).not.toMatch(/write it below|neeche likh/i);
    }
  });
  it('the timeout copy names the 2-minute cap in every locale', () => {
    for (const lang of LANGS) {
      expect(t(lang, 'listenTimeoutTitle')).toMatch(/2/);
      expect(t(lang, 'listenTimeoutBody')).toMatch(/2/);
    }
  });
});

describe('step 25 N5: English recovery-scam shapes score danger', () => {
  it('the E2E #9 sentence flags both the promise and the fee demand', () => {
    const v = analyzeShield('I will get your money back, first send the fee');
    expect(v.level).toBe('danger');
    expect(v.score).toBe(9);
    expect(v.flags.map((f) => f.rule).sort()).toEqual(['advance-fee', 'recovery-promise']);
  });
  it('the reversed word order scores the same', () => {
    const v = analyzeShield('Send the fee first, then I will get your money back');
    expect(v.level).toBe('danger');
    expect(v.flags.map((f) => f.rule).sort()).toEqual(['advance-fee', 'recovery-promise']);
  });
  it('a lone fee-first demand is suspicious, not danger, and the safe example stays 0', () => {
    expect(analyzeShield('Please send the fee first').level).toBe('suspicious');
    expect(analyzeShield('Your OTP is 482913. Do not share it with anyone.').score).toBe(0);
  });
});
