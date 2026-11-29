import { describe, expect, it } from 'vitest';
import { extractIncident, maskCredentials } from './extract';
import { makeDemoFresh } from '../../demo/seed';
import { whenText } from '../../i18n';
import type { StoredIncident } from '../../state/store';

// Step 23 (B1): a 16-digit card number in the same free text corrupted
// the amount — the masked card's surviving last 4 digits ("•••• ••••
// •••• 1111") were read as money, so "twenty thousand" + card 4111…
// parsed to ₹1,111. The amount input now strips masked long-number
// remnants before parsing; the stored transcript keeps its last 4.
describe('step 23 B1: card/Aadhaar numbers never corrupt the amount', () => {
  const probe =
    'I got a call from someone claiming to be from SBI customer care. They said twenty thousand rupees was debited from my account. My card number is 4111111111111111. I did not share any OTP with anyone.';

  it('exact E2E #8 probe sentence parses ₹20,000, not ₹1,111', () => {
    const { incident } = extractIncident(probe, new Date('2026-11-28T23:15:00'));
    expect(incident.amount.value).toBe(20000);
    expect(incident.bank.value).toBe('SBI');
    expect(incident.method.value).toBe('card');
    expect(incident.credentialShared).toBe(false);
  });

  it('masked transcript keeps only the card last 4', () => {
    const { maskedTranscript } = extractIncident(probe, new Date('2026-11-28T23:15:00'));
    expect(maskedTranscript).toContain('1111');
    expect(maskedTranscript).not.toContain('4111111111111111');
  });

  it('"2 lakh 50 thousand" + card still parses ₹250,000', () => {
    const { incident } = extractIncident(
      '2 lakh 50 thousand rupees debited, my card number is 4111111111111111',
      new Date('2026-11-28T23:15:00'),
    );
    expect(incident.amount.value).toBe(250000);
  });

  it('digit amount + card parses the digit amount', () => {
    const { incident } = extractIncident(
      '20000 rupees debited from my account, card 4111 1111 1111 1111',
      new Date('2026-11-28T23:15:00'),
    );
    expect(incident.amount.value).toBe(20000);
  });

  it('card alone is not money — amount stays null, never ₹1,111', () => {
    const { incident } = extractIncident(
      'My card number is 4111111111111111, someone called about it',
      new Date('2026-11-28T23:15:00'),
    );
    expect(incident.amount.value).toBeNull();
  });

  it('12-digit Aadhaar + "twenty thousand" parses ₹20,000', () => {
    const { incident } = extractIncident(
      'twenty thousand rupees debited, my Aadhaar is 123456789012',
      new Date('2026-11-28T23:15:00'),
    );
    expect(incident.amount.value).toBe(20000);
  });

  it('UTR still extracts when a card number is present too', () => {
    const { incident } = extractIncident(
      'twenty thousand rupees debited, UTR 432109876543, card 4111111111111111',
      new Date('2026-11-28T23:15:00'),
    );
    expect(incident.amount.value).toBe(20000);
    expect(incident.utr.value).toBe('432109876543');
  });

  it('regressions: word, decimal, k-shorthand and Hindi amounts still parse', () => {
    const at = (t: string) => extractIncident(t, new Date('2026-11-28T23:15:00')).incident.amount.value;
    expect(at('twenty thousand rupees debited')).toBe(20000);
    expect(at('2 lakh 50 thousand rupees debited')).toBe(250000);
    expect(at('1.5 lakh rupees debited')).toBe(150000);
    expect(at('20k rupees debited')).toBe(20000);
    expect(at('bees hazaar rupaye kat gaye')).toBe(20000);
    expect(at('one lakh twenty thousand rupees debited')).toBe(120000);
  });

  it('maskCredentials masks the full card run before parsing sees it', () => {
    const { text } = maskCredentials('card 4111111111111111');
    expect(text).toBe('card •••• •••• •••• 1111');
  });
});

// Step 23 (B4): the seeded demo's times must reconcile — fraud time,
// Reported time, ring and follow-up dues from ONE clock (the fiction is
// "fraud 20 minutes ago, reported at once"), and the display must be
// minute-precise, not hour-rounded.
describe('step 23 B4: demo incident times come from one clock', () => {
  function fakeStored(): StoredIncident {
    return {
      id: 'rk-test',
      createdAt: '2026-11-28T23:13:00.000Z',
      fraudAt: '2026-11-27T22:00:00.000Z',
      fraudAtDisplay: 'kal, 10 baje',
      amount: 20000,
      method: 'UPI',
      bank: 'HDFC',
      utr: '432109876543',
      fraudType: 'otp-impersonation',
      credentialShared: true,
      contactChannel: 'customer-care call',
      confirmed: { amount: true, fraudAt: true, method: true, bank: true },
      transcript: 'test',
      maskedCredentials: false,
      callTappedAt: null,
      coachDoneAt: null,
      caregiverMode: false,
      demo: true,
      status: 'reported',
    } as StoredIncident;
  }

  it('fraudAt, createdAt and the display all sit at now − 20 minutes', () => {
    const now = new Date(2026, 10, 28, 23, 13, 0);
    const fresh = makeDemoFresh(fakeStored(), now);
    const expected = new Date(now.getTime() - 20 * 60_000).toISOString();
    expect(fresh.fraudAt).toBe(expected);
    expect(fresh.createdAt).toBe(expected);
    expect(fresh.fraudAtDisplay).toBe('aaj, 10:53 baje');
  });

  it('hour-exact fraud keeps the hour-only display', () => {
    const now = new Date(2026, 10, 28, 23, 20, 0);
    expect(makeDemoFresh(fakeStored(), now).fraudAtDisplay).toBe('aaj, 11 baje');
  });

  it('a fraud just after midnight reads "kal", not "aaj"', () => {
    const now = new Date(2026, 10, 29, 0, 5, 0);
    expect(makeDemoFresh(fakeStored(), now).fraudAtDisplay).toBe('kal, 11:45 baje');
  });

  it('whenText carries minutes when non-zero, hour-only when zero', () => {
    const d = new Date();
    d.setHours(22, 53, 0, 0);
    expect(whenText(d.toISOString(), null, 'en')).toBe('today at 10:53 PM');
    expect(whenText(d.toISOString(), null, 'hi')).toBe('आज रात 10:53 बजे');
    d.setMinutes(0);
    expect(whenText(d.toISOString(), null, 'en')).toBe('today at 10 PM');
    expect(whenText(d.toISOString(), null, 'hi')).toBe('आज रात 10 बजे');
  });
});
