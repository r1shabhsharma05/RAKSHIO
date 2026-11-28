# Live E2E #6 — RAKSHIO v10 (Step 18) — 28 Nov 2026, 12:58–13:05 IST

Device Chrome, TRUE 1366px viewport (screenshots 1366×577). 1034px NOT tested:
this browser setup offers no way to resize the viewport, and zoom was not used
as a proxy — that width remains untested. No real calls, no complaint, no
message, wipe/reset not used.

## Step 18 fixes — verdicts

(1) Incident detail English — VERIFIED for new incident #RK-MX03B9CG (probe
"Mere SBI account se kal shaam 7 baje bees hazaar rupaye kat gaye" → ₹20,000;
confirm gate: Amount ₹20,000, When "yesterday at 7 PM", How UPI, Bank SBI 4th
item). Detail page all English: "Your incident card", Amount / When it
happened / How / Bank/App / UTR ("Not received") / Fraud type ("Unauthorised
debit"), Panic-to-Proof timeline (Reported, 1930, Portal complaint, Notify
bank, Evidence vault, Done), "Go to next step", all 8 tool buttons, reset link
"Reset: file a new report for a new fraud". None of "Rashi", "Kab hua",
"Kaise gaye", "Nahi mila" appears. Only Hinglish: Situation Guide link title
(intentionally Hinglish, exempt). Leftovers VERIFIED: "Start a new report",
"Dismiss notification", Care SOS preview fully English ("I have been defrauded
— I need help. Amount: ₹20,000. Time: yesterday at 7 PM. Please help me call
1930. Do not share an OTP with anyone. — via RAKSHIO").
NOT VERIFIABLE (not broken): OTP-shared alert + masked-credentials note never
render for this incident (Copy Deck "OTP/PIN shared?: No"); a second probe
mentioning OTP sharing produced no OTP question/item, so those two wordings
could not be checked through any available flow.
(2) English survives reload — VERIFIED. F5 on incident detail kept English;
Report "You are safe", Settings English.
(3) Mark done one click — VERIFIED. Button below the fold; scrolled fully
into view first, then ONE click advanced Guardian 1h → 24h (Due 29 Nov,
12:59 pm).
(4) Dock at max scroll — VERIFIED at 1366px. Footer fully visible ("RAKSHIO
never asks for your OTP / PIN / CVV…" + "Photo by GoodLifeConstruction");
Demo card bottom edge + last buttons (incl. Guardian Mark done) clear above
the dock. Mid-scroll overlap seen, by design. NOT TESTED at 1034px.
Crash screen + chunk-load fallback English — NOT TESTED (no crash/failure
occurred, no safe way to force one; not broken, untested).

## Regression — all PASS except Judge confirmation

Home widgets (all populated for #RK-MX03B9CG); probe → ₹20,000 + Bank 4th
item; Coach Done ("✓ Logged — the call button was tapped…" + toast, see new
bug 2); Portal ack 1930TEST0001 saved, countdown 23h 59m, Copy Deck picked it
up; Bank SBI→HDFC 1800 1600 / 1800 2600; Vault "Fraud SMS test" (SHA-256
098c238b7e71…), "✓ Chain is correct — 1 entries", tamper test on copy only
("Chain BROKEN — record #1 was changed... the real entries are safe"), real
chain re-verified; Shield danger 9 + red disagreement warning, suspicious 5 /
model 62%, safe 0 / model 1%; Care QR + wa.me link builds (not clicked);
Proof PDF 2 KB + ZIP 3 KB downloaded, root hash 098c238b…, ack included;
Incidents search "MX03B9CG" → 1 of 6, "Awaiting Portal (4)" → exactly 4;
Guide "SIM" → 1, courier detail opens; Judge Mode section present + English,
but its confirmation is broken (new bug 1).

## New bugs

1. [MEDIUM] Judge Mode confirmation misstates the active incident. On
#/report, Judge Mode → "Run the seeded scenario (₹20,000 UPI)" opens
"This will switch the active incident" saying "No active incident yet —
seeding creates the first one." FALSE: #RK-MX03B9CG (₹20,000, SBI,
Unauthorised debit) was active the whole session; Home shows "Current
Incident — Active · #RK-MX03B9CG". Names no active incident at all. Cancel
clicked, no switch happened. NOTE: E2E #4 verified the #/judge-page confirm
naming the incident — this is the #/report-section confirm, likely a
different component that does not read the active incident.
2. [LOW] Coach "Done" logs a call tap that never happened. Only "After the
call, press 'Done'" pressed (Call 1930 button never tapped) → "✓ Logged —
the call button was tapped" + toast "Call tap logged". Honesty note
("RAKSHIO does not know whether the call happened") mitigates, but the log
attributes a tap to the wrong button.
3. [LOW, observation] Text report flow does not capture OTP sharing or
free-text times: OTP-sharing probe → no OTP question/item; "yesterday
evening" as the when-answer → confirm gate "When it happened: Unknown"
(draft discarded, no second incident created). Consequence: the Step 18
OTP-shared alert may be unreachable via text reporting.

## Test artefacts left in app (browser local only)

Incident #RK-MX03B9CG (₹20,000, SBI, Awaiting Portal), ack 1930TEST0001,
Vault entry "Fraud SMS test", Guardian advanced to 24h step, bank kit HDFC,
Care SOS sharing enabled. Five pre-existing incidents already present.
