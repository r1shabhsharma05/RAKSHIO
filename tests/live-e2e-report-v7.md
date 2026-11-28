# Live E2E #3 — RAKSHIO v7 (Steps 12–15)

- **When:** 28 Nov 2026, 00:44–00:55 IST (10 min, device Chrome, desktop 1366×633/577)
- **URL:** https://bright-boba-9edf34.netlify.app (v7, deploy `6b09d6596a167a2014eb6c6f`)
- **Scope:** every feature, every button. No 1930 call, no complaint filed, no message sent, wipe/reset not used.

## WORKED

- **Home:** loads, Golden Hour Clock, current-incident card, quick actions, follow-up guardian, all feature tiles; fonts normal size; one H1 per page.
- **Theme:** light/dark toggle works (dark looks charcoal, not true black — bug 6).
- **Language:** Hindi fully Devanagari, Hinglish complete; English only partial (bug 2).
- **Global search palette:** opens, lists sections, filters; "guide" returns "No matching sections" (bug 5).
- **Report Fraud:** Text Mode, exact probe "Mere SBI account se kal shaam 7 baje bees hazaar rupaye kat gaye" → Rashi ₹20,000 (correct, not ₹7), Kab "kal, 7 baje", Kaise UPI (after 1 follow-up "UPI se"). Confirm gate required all three "Haan". Correction flow ("Galat hai" → 25000 → "Sahi karein") → ₹25,000. Submit created incident #rk-mwzd5jrt (SBI on card). Voice screen renders with live timer; mic unavailable in this browser; graceful error "Mic se sunne me dikkat aayi" + retry/text fallback. "Demo data bharo" jumps to confirm gate with ₹20,000.
- **1930 Call Coach (#/coach):** personalised script (₹25,000, SBI, UPI), checklist ticks, "Done" → "✓ Logged — Call tap hua…" + toast. No call placed.
- **Portal Assistance (#/portal):** ack "1930X1234567" saved (toast), live 24h countdown, Copy Deck updated, Copy button toasted "Copy ho gaya"; portal link href verified https://cybercrime.gov.in (not opened/filed).
- **Bank Alert Kit (#/bank):** SBI→HDFC changed helplines (1800 1600 / 1800 2600) and draft to HDFC; bank ref "HDFCREF98765" saved. Helplines not clicked.
- **Evidence Vault (#/vault):** entry "Fraud SMS test" saved; OTP 483920 redacted to ••••••, Aadhaar to •••• •••• 9012; hash bef0a6639859… shown; "Chain verify" → "✓ Chain sahi hai — 1 entries"; tamper test reported "Chain TOOTI" on the copy, real vault untouched — real entry unchanged (same hash), re-verify passed.
- **Second-Scam Shield (#/shield):** Danger example → KHATRA 9; Suspicious → SHAK 5; Safe → 0 "Theek lagta hai". TF.js model loads, disclosure present: "16,128 real messages (SMS + email); held-out test accuracy 96.2% (1615 messages)", on-device, rules override model. BUT model scored danger example 3% scam — bug 1. Suspicious 62%, safe 1%.
- **Care Circle (#/care):** consent checkbox gates SOS card; QR renders; 9876543210 → correct wa.me/919876543210 link with prefilled SOS text (href verified, not sent).
- **Proof Pack (#/proof):** 1 evidence entry, root hash bef0a66398591127…, ack 1930X1234567, root-hash QR; PDF downloaded (2 KB), ZIP downloaded (3 KB), success toasts.
- **Incidents:** list loaded after ~11 s skeleton; search "SBI" returned both incidents; "Bank Notified (2)" filter worked; detail status → Bank Notified; "After 1 hour" follow-up Done; .ics downloaded (376 bytes).
- **Settings:** Calm-prompt toggle, speech-language select (en-IN→hi-IN→back), TTS slider (0.85→0.95→back to 0.85×), JSON export downloaded (2 KB). All test changes restored afterward.
- **Judge Mode (#/judge):** opened; seeded "₹20,000 UPI" scenario created incident #rk-mwzdcvpr (kal 10 baje, UPI, HDFC, UTR 432109876543).
- **Situation Guide (#/guide):** counts All 32, Money lost 25, No money lost 1, Account 4, Call/Message 2 (sums to 32). Search "SIM" → 1 result (SIM swap); "Account (4)" chip + search still returned it; search "courier" → "Parcel / courier dhokha" detail (#/guide?id=courier-scam) has all 5 sections + related guides.
- **Home share buttons:** "Share on WhatsApp" and "Share QR (Offline)" both route to #/care; no message sent.

## BUGS

1. **CRITICAL — TF.js model false negative on the danger example:** "Turant OTP batao, warna account band ho jayega" → rules KHATRA 9 but "Model scam score: 3% — model ko ye safe lagta hai." Dangerously reassuring signal next to KHATRA. (Known Hinglish gap, now live-visible.)
2. **HIGH — English translation incomplete:** with English selected, Golden Hour Clock, current-incident card, action-plan steps, snapshot, and body copy of Report/Coach/Portal/Bank/Vault/Shield/Care/Proof/Settings stay Hinglish; only headings, nav, labels translate. Hindi and Hinglish complete.
3. **HIGH — Top-bar overlap at 1366px:** global search pill overlaps the Caregiver button (left edge/icon clipped) in every screenshot.
4. **MEDIUM — Bottom floating dock overlaps content:** covers footer text on Home/Report, cuts off Shield result card ("KHATRA — mat ka…" + model line hidden behind dock), covers guide card's "Read the full guide →" text.
5. **MEDIUM — Situation Guide orphaned:** no link in sidebar or dock; global search "guide" finds nothing; reachable only via direct #/guide URL or Home widget link.
6. **MEDIUM — Dark theme not true black:** background reads dark charcoal/grey, not #000000 (visual judgement; pixel sampling unsupported in this browser). Step 11 set #000000 in CSS — the dimmed background photo + scrim is what shows.
7. **MEDIUM — Slow page loads:** Incidents list ~11 s skeleton; Vault, Care Circle, Proof Pack each ~5 s skeleton before content.
8. **LOW — Duplicate visible headings:** most pages render the same title twice as H1 + identical H2 (e.g. "Incident Dashboard", "1930 Call Coach", "Settings", "Portal Assistance").
9. **LOW — Confirm gate omits Bank:** probe's SBI captured (on incident card) but confirm gate only asks Rashi / Kab hua / Kaise gaye — bank cannot be corrected/confirmed there.
10. **LOW — HDFC helpline numbers look wrong:** "1800 1600" and "1800 2600" unusually short (SBI's 1800 11 2211 / 1800 425 3800 look plausible). Flagged for a data check; not verified externally.
11. **LOW — Home follow-up "Mark done" needed two clicks to visibly advance:** first click appeared to do nothing (still "After 24 hours"), second advanced to "After 3 days". (Detail-page Mark done worked on first click.)
12. **LOW — Text nit:** Report safety card reads "10second me ye card band ho jayega" (missing space).
13. **OBSERVATION / UX RISK — Data scoped per active incident with no warning:** Judge Mode seed silently replaced the active incident; previously saved ack number (1930X1234567), bank ref, vault entry and Care Circle consent no longer appeared on Home/Portal/Care (they remain under the old incident in the Incidents list). Caregiver mode was also ON by default on first load.

## NOT TESTED

Actually calling 1930 or any bank number (forbidden); filing a real complaint (forbidden); sending a WhatsApp message (forbidden); wipe/reset (forbidden); "Restore defaults" in Settings; mic recording (mic unavailable in this browser — UI + fallback verified); console errors (no console access in this browser tooling — no visible errors or failed loads observed).

## Downloads captured by the test

- rakshio-followup-1h.ics (376 bytes), RAKSHIO-proof.pdf (2 KB), RAKSHIO-proof-pack.zip (3 KB), rakshio-export.json (2 KB) — in `~/workspace/browser_downloads/`.
