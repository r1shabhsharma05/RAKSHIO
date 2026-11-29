# Live E2E #9 — v14 (Step 23 build) — 29 Nov 2026, 13:14–13:30 IST

Device Chrome, TRUE 1366×577. Live: https://bright-boba-9edf34.netlify.app (v14, deploy 6b0bcdb0).
Step 24 items are NOT live (Netlify credits exhausted) and were NOT counted as bugs.
No real 1930/bank call, complaint, message, wipe or reset.

## Step 23 fixes

- **B1 VERIFIED** — free text "My card number is 4111111111111111 and twenty thousand rupees debited from my SBI account via UPI" → confirm gate Amount ₹20,000 (not ₹1,111), When yesterday at 7 PM, How UPI, Bank SBI. Incident #RK-MX1JDLWD created.
- **B2 VERIFIED** — bare URLs /guide, /shield, /donotpay each land on their own page, not Home. URL rewrites to /#/guide etc. after load.
- **B3 VERIFIED** — Shield dark theme: typed text "I will get your money back, first send the fee" renders white on dark, readable.
- **B4 VERIFIED** — Judge Mode seeded demo #RK-MX1JEB1O, ₹20,000 HDFC UPI: fraud "today at 12:57 PM", reported "29 Nov, 12:57 pm", Home Golden Hour 00:39:54 at 13:17 (~40 min left of 60). One clock, ~20 min old.
- **B5 VERIFIED** — after "Back to my real incident" restored #RK-MX1JDLWD, demo #RK-MX1JEB1O keeps its DEMO badge in the Incidents list (older demo #RK-MX0P7SW7 also keeps its badge).
- **B6 VERIFIED** — Coach script "₹20,000 was debited from my account…" — single ₹. "Your clocks" wraps complete: "3 working days from the bank's message to you (five calendar days from 1 Jan 2027). The bank's own notice governs."
- **B7 PARTIAL (Low)** — typing "abc" in the Portal ack field warns naming ONLY 329: "That does not look like a 1930 acknowledgement number — real ones are 14 digits starting 329 (1930)". Both 229 and 329 appear only in the expanded warning after Save: "…starting 329 (1930) or 229 (portal). Saved anyway; check it before you share it." Part 2 VERIFIED: 22912345678901 saved ("Ack number saved", no warning, Copy Deck shows it), portal countdown "23 hours 59 min".
- **B8 PARTIAL** — content clears the floating bottom nav at max scroll on ALL 17 pages/screens (Home, Report, Listen, Incidents, Incident detail, Coach, Portal, Bank, Vault, Shield, Care, Proof, Guide, Guide detail, Settings, Judge, Do Not Pay) — VERIFIED. BUT left icon rail BROKEN: 7th/bottom icon clipped at the viewport bottom at 1366×577 on every page (only a sliver visible; rail pill extends below viewport). **NEW BUG N1, Medium.**

## Step 22 mic fix UI

- Settings "Mic check" section + "Run mic check" button — VERIFIED present. Running it: "Listening… speak now", then "Nothing heard yet — still listening. Come closer and speak loudly again, or press Retry." (No mic input in this browser; no audio recorded.)
- Listen error state NOT OBSERVABLE: mic permission granted (empty stream, level 0), timer counted, no error ever occurred, "Done — stop listening" returned to Report. No Retry button and no "Check code:" diagnostic line ever appeared — UNVERIFIED, not disproven. Only a real mic failure on Rishabh's Chrome can trigger it.

## Full regression — all PASS

- Probe: "Mere SBI account se kal shaam 7 baje bees hazaar rupaye kat gaye" → ₹20,000, yesterday 7 PM, UPI, SBI → incident #RK-MX1JI72R.
- Confirm gate (4 questions incl. Bank) VERIFIED on both B1 and probe incidents.
- Coach Done honest: "✓ Noted — you marked the call step done. This only says you pressed Done. RAKSHIO does not know whether the call happened or the complaint was filed."
- Portal ack + 24h countdown VERIFIED (see B7).
- Bank draft VERIFIED: SBI 1800 11 2211 / 1800 425 3800 / fraud line 1800 11 1109, draft ₹20,000, yesterday 7 PM, UPI.
- Vault VERIFIED: "SBI debit SMS" added (UTR masked •••• •••• 1098, hash 0ac510eac324…); "✓ Chain is correct — 1 entries, no changes."; tamper test on a copy only: "Chain BROKEN — record #1 was changed. The real entries are safe…"; re-verify real chain: still correct.
- Shield VERIFIED: danger 9, suspicious 5, safe 0.
- Care VERIFIED: SOS preview + offline QR; wa.me link BUILT for 919876543210, NOT clicked/sent.
- Proof VERIFIED: PDF 2 KB + ZIP 3 KB downloaded; root hash 0ac510eac32435d7…, ack 22912345678901 shown. Page notes PDF is Latin-script Hinglish (Devanagari = Step 24, not live).
- Incidents search/filter VERIFIED: "HDFC" → 4; + "Reported" filter → 4.
- Guide VERIFIED: "SIM" → 1 result "SIM swap"; detail with all 5 sections + related guides.
- Settings toggles persist VERIFIED (Large type ON → reload still checked → restored OFF). English survives reload VERIFIED.

## New bugs

- **N1 Medium** — left icon rail 7th/bottom icon clipped at 1366×577 on every page (see B8).
- **N2 Low** — bottom-nav active-page icon renders dark-on-dark, effectively invisible: Report (mic), Incidents (grid), Vault (square-X), Settings (wallet). Home is the exception (white-circle highlight). Verified in 2×/3× crops.
- **N3 Low** — Listen 2-minute cap not enforced: no speech, timer ran to 02:18 and kept listening past the stated "up to 2 minutes"; no auto-stop, no "no speech heard" state.
- **N4 Low** — Mic check result text says "press Retry" but no button is labelled Retry (button is "Run mic check").
- **N5 Low (observation)** — Shield custom text "I will get your money back, first send the fee" scored 0 with no flags, although "send the fee" looks like a red-flag phrase; built-in examples score correctly (9/5/0). Investigate before adding a rule.

## Observations (not bugs)

- Invalid ack "abc" is saved anyway (soft-save; warning discloses "Saved anyway; check it before you share it"). Overwritten by the valid 229 ack on the same incident.
- Demo incidents count in the incident total (13) but their amounts are excluded from the total reported amount: ₹4,95,000 = ₹4,55,000 pre-existing + ₹20,000 (B1) + ₹20,000 (probe).
- Pre-existing test data persisted (10 incidents incl. ₹2,50,000 OTP scam #RK-MX0PJ9GP, demo #RK-MX0P7SW7); this run added 3 → final 13 incidents, ₹4,95,000, 13 Open, 0 Closed; Reported 5, Awaiting Portal 7, Bank Notified 1. Storage intact across reload (~8 KB, Vault 1 entry).
- Step 24 items not reported as bugs per instructions; Proof page itself confirms Devanagari PDF is not live.
