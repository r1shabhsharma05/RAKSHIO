// Seeded demo story (₹20,000 unauthorised UPI debit). A test aid so the loop
// runs without a microphone; it is not Judge Mode (Step 2).
export const DEMO_TRANSCRIPT =
  'Mere account se bees hazaar kat gaye. Mujhe ek customer-care number se call aaya tha, OTP manga, phir paise nikal gaye. Kal subah das baje HDFC se UPI se gaye. UTR 432109876543.';

import type { StoredIncident } from '../state/store';

// Step 21 (D4): the seeded demo used to carry yesterday's fraud time, so
// a cold open showed "Time over" on every deadline chip. A demo incident
// is always 20 minutes old — the golden hour is live whenever a judge
// opens it. The display string is rebuilt from the same date, so the
// when-line and the stored Date never disagree. demo:true marks the
// incident as fictional everywhere it is shown (D2 sandbox).
// Step 23 (B4): ONE clock — the fiction is "fraud 20 minutes ago,
// reported at once", so Reported, the ring and the follow-up dues all
// derive from the same instant as the fraud time. Before, createdAt
// stayed at seed time while fraudAt was 20 minutes earlier, so the ring
// disagreed with the displayed times and the dues. The display carries
// minutes when they are non-zero ("aaj, 10:53 baje") — an hour-rounded
// "10 baje" for a 10:53 fraud reads as 10:00 sharp, which is what made
// the 00:39 ring look wrong next to it.
export function makeDemoFresh(s: StoredIncident, now = new Date()): StoredIncident {
  const fraudAt = new Date(now.getTime() - 20 * 60_000);
  const hour12 = fraudAt.getHours() % 12 === 0 ? 12 : fraudAt.getHours() % 12;
  const mm = fraudAt.getMinutes();
  // The display day follows the same date: at 00:05 the fraud was
  // yesterday 23:45, so "aaj" would disagree with Reported ("kal").
  const dayWord = fraudAt.toDateString() === now.toDateString() ? 'aaj' : 'kal';
  return {
    ...s,
    createdAt: fraudAt.toISOString(),
    fraudAt: fraudAt.toISOString(),
    fraudAtDisplay: mm === 0 ? `${dayWord}, ${hour12} baje` : `${dayWord}, ${hour12}:${String(mm).padStart(2, '0')} baje`,
    demo: true,
  };
}
