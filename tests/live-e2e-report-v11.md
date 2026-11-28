# Live E2E #7 — RAKSHIO v11 (Step 19) — 28 Nov 2026, 14:38–14:52 IST

Device Chrome, TRUE 1366px viewport only (viewport height varied 768→577).
1034px and 390px NOT reached (no window-resize control, no zoom proxy used).
Offline mode NOT tested (no network toggle). Language already English on load,
stayed English. Probe incident #RK-MX06WIAL (₹20,000, SBI, UPI, yesterday 7 PM,
OTP shared: Yes). No real 1930/bank call, no complaint, no message, wipe/reset
not used. Shared profile already had 6 earlier incidents (incl. seeded
#RK-MX03B9CG).

## Step 19 fixes — verdicts

(1) Judge confirm — VERIFIED. Report page shows "Current active incident:
#RK-MX06WIAL (₹20,000)"; confirm reads "Current active incident #RK-MX06WIAL
(₹20,000) stays saved…" — names number + amount, no "No active incident yet".
Cancelled, no seeding/switching.
(2) Coach Done honesty — VERIFIED on-page. Done-only (Call never tapped):
"✓ Noted — you marked the call step done. This only says you pressed Done.
RAKSHIO does not know whether the call happened or the complaint was filed."
LIMITATION: Proof PDF downloaded (2 KB) but its text could not be read from
the browser — PDF wording about the call still unchecked live.
(3) English times — VERIFIED. "yesterday evening" → "yesterday at 7 PM";
"yesterday 7 pm" in free text → "yesterday at 7 PM". BUT see new bug 1: the
same draft's amount in English words was lost.
(4) OTP question — VERIFIED. Flow asks "Did you share your OTP or PIN with
anyone?"; Yes → detail page "You had shared your OTP/PIN — block your
card/UPI at once…" + Copy Deck "OTP/PIN shared?: Yes".
(5) Triage + Guide English — VERIFIED with caveats. Triage headings all
English; Guide detail section headings all English (SIM swap + courier).
Caveat: guide TITLES remain Hinglish ("Parcel / courier dhokha", "UPI fraud /
bina permission debit") — treated as intended naming, flagged for judgement.
Triage h1 reads "Home" while URL is #/triage — new bug 3 (Low).
(6) Multi-bank — VERIFIED. "Mere SBI account se HDFC account me yesterday
7 pm ko 20000 rupees UPI se transfer ho gaye" → Bank SBI (first mentioned).
Draft abandoned, no incident created.
(7) 390px buttons — NOT TESTED (window cannot be made 390px wide).
(8) Ack format — VERIFIED. Placeholder "E.g.: 329XXXXXXXXXXX" (14 chars,
starts 329).
(9) Offline first visit — NOT TESTED (no offline toggle). Hard reload rendered
fine, English + data persisted.

## Regression — all PASS at 1366px

Home widgets; probe → ₹20,000; confirm gate (Bank 4th item); Coach Done;
Portal ack 32912345678901 saved, countdown 23h 59m; Bank SBI→HDFC 1800 1600 /
1800 2600; Vault add + chain verify + tamper on copy only (see new bug 2);
Shield danger 9 + red disagreement warning (model 3%), suspicious 5, safe 0;
Care QR + wa.me link (not clicked); Proof PDF 2 KB + ZIP downloaded (Evidence
entries 1, root hash 6d3f68445b49e8f3…, ack included, Root hash QR); Incidents
search "MX06WIAL" → 1, "Reported (2)" filter; Guide "SIM" → 1, courier detail;
English survives reload; Mark done 1 click (scrolled into view); dock clear at
max scroll.

## New bugs

1. [HIGH] English amount-in-words silently lost. Free text "Yesterday
evening, twenty thousand rupees were debited from my SBI account via UPI"
did not extract the amount (flow asked Q1 "How much money went?"); answering
"twenty thousand" was accepted and moved on, yet confirm gate showed Amount:
"Unknown" (When in the same gate correctly showed "yesterday at 7 PM"). The
question's placeholder invites "twenty thousand, or 20000". Hindi "bees
hazaar" extracts ₹20,000; digits extract correctly. English speakers writing
amounts in words get an incident with an unknown amount.
2. [HIGH, intermittent] Vault evidence entry silently lost. "Fraud SMS test"
(hash 298284e4bf53…) saved, chain-verified, tamper-demoed, re-verified at
14:48 — by 14:50 Vault + Proof Pack showed 0 entries; a later entry made the
count (1), proving the first was gone. Two later entries ("Reload persistence
test", 6d3f68445b49…; "Third entry reload test", 53fc272a293a…) survived
repeated reloads + navigation, so the loss did NOT reproduce and its trigger
is unidentified. Related (Low): Vault/Proof initially render "0 / No evidence
yet" before stored evidence loads — looks like data loss.
3. [LOW] Triage page h1 says "Home" though URL is #/triage.

## Test artefacts left in app (browser local only)

Incident #RK-MX06WIAL (₹20,000, SBI, OTP shared Yes, Awaiting Portal), ack
32912345678901, Guardian 1h marked Done, bank kit HDFC, 2 Vault entries
("Reload persistence test", "Third entry reload test").
