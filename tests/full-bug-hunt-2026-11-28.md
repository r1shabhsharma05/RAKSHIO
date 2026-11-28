# RAKSHIO — Full Bug Hunt, 2026-11-28

Hunt only. No source file changed. Live site at hunt time: v10, HEAD `54bb890b`
(live chunk `index-nA_yfaVw.js` 200, old v9 chunk `index-Srw5Lu4-.js` 404).
Local suite: **vitest 61/61 (exit 0), Playwright 76/76 (exit 0)**.

- **Group A — confirmed bugs to fix: 15** (5 Medium, 10 Low)
- **Group B — untestable here: 7**
- **Group C — non-bugs / by design: 14**

---

## Group A — Confirmed bugs to fix

### Medium

**A1 — Judge confirm on #/report says "No active incident yet" while one is active**
(E2E #6 bug a, confirmed end-to-end)
- Files: `src/dashboard/ReportFlow.tsx:214` (renders `<JudgeScreen showTitle …/>` with **no
  `active` prop**), `src/screens/Judge.tsx` (defaults `active` to undefined → confirm branch
  renders `judgeWarnNoIncident`).
- Repro: seed demo incident → `#/report` → "Judge Mode — bina mic ke demo chalao" →
  "Seeded scenario chalao (₹20,000 UPI)". Alert reads: "Isse active incident badal jayega /
  Abhi koi active incident nahi hai — seeding se pehli incident banegi."
- Note: the `#/judge` route is correct (`JudgePage.tsx` passes `active` from
  `useDashboard(s => s.active())`) — E2E #4 verified that one. Only the #/report-section
  confirm is broken.
- Evidence: hunt probe log `/tmp/hunt-probe-spec.log` ("judge warn text").

**A2 — Coach Done logs a call tap when only Done was pressed; Proof PDF then claims a 1930 call happened**
(E2E #6 bug b, confirmed end-to-end)
- Files: `src/dashboard/ToolPages.tsx:142` (wires **both** `onCallTap={logCallTap}` and
  `onDone={logCallTap}`), `src/screens/Coach.tsx:82` (Done → `onDone()` + toast "Call tap
  logged"), `src/engines/proof/proofpack.ts:54` (PDF renders `1930 call tap hua: Haan` from
  `callTappedAt`).
- Repro: seed demo → `#/coach` → press Done **without** tapping "Call 1930". Note shows
  "✓ Logged — Call tap hua…". `localStorage rakshio.incidents.v1` now has
  `callTappedAt=<timestamp>`. A Proof Pack built from this incident tells the bank/police a
  1930 call happened when it did not.
- Evidence: hunt probe log (`coach tapped stored: callTappedAt=2026-11-28T07:48:11.768Z`).
- Note: `Coach.tsx:10` header comment ("'Done' logs that the button was tapped — never that
  the call happened") contradicts the implementation, which logs a call tap.

**A3 — English time expressions parse to null and cannot be fixed in-flow**
(E2E #6 bug c, part 1 — confirmed via engine probe)
- Files: `src/engines/understanding/extract.ts` (`normalize()` maps Devanagari→roman only;
  `parseFraudAt` tests only `/parson|kal|aaj/` for day offset, hour only via "baje",
  part-of-day only `dopahar|shaam|raat|subah`), `src/dashboard/ReportFlow.tsx:109-117`
  (`mergeField` re-runs the same extractor for gap answers) and `:209` (`onCorrect` →
  `mergeField`).
- Repro (vitest probe, `new Date('2026-11-28T12:00:00+05:30')`):
  - "Mere SBI account se **yesterday evening** bees hazaar rupaye kat gaye" → `fraudAt: null`
  - "Mere account se **yesterday 7 pm** bees hazaar rupaye kat gaye" → `fraudAt: null`
  - Same sentences in Hindi work: "kal shaam 7 baje" → parses; "aaj subah" → parses;
    full Devanagari "कल शाम ७ बजे बीस हज़ार रुपये कट गए" → amount ₹20,000, fraudAt
    2026-11-27T19:00.
- Why it is unfixable in-flow: a gap answer of "yesterday evening" goes through the same
  extractor → still null → user must Skip ("pata nahi") or the confirm gate shows
  "Unknown". A confirm-gate correction typed the same way also re-runs `mergeField` and
  fails, leaving the field `pending` again (correct → still wrong → correct loop).
  Incident card + Proof PDF end up "Pata nahi"/Unknown for time even though the user
  stated it twice.
- Evidence: `/tmp/hunt-probe.log` (10/11 probe tests pass; the 1 failure was the probe's
  own wrong expectation, see A7).

**A4 — OTP sharing is never asked about; the Step 18 OTP alert is nearly unreachable**
(E2E #6 bug c, part 2 — confirmed via engine probe + code trace)
- Files: `src/dashboard/ReportFlow.tsx:22` (`computeGaps` asks only amount/fraudAt/method/bank
  — never OTP), `src/engines/understanding/extract.ts:238` (`credentialShared` requires
  (otp|pin|cvv|password) + (manga|maanga|bata|diya|bheja|share|install)).
- The alert itself works (`src/screens/Incident.tsx:66`, `src/engines/ack/ack.ts:55`) but is
  reachable only if the user volunteers a matching phrase in the initial transcript.
  Probe: "Maine apna OTP share kar diya" → true; "OTP manga" → true; "OTP de diya" → true;
  **"Usne mera OTP le liya" → false** ("le liya" not in the verb list). The E2E #6 OTP probe
  draft was discarded, so the alert never had a chance to render live either.
- Fix direction: ask about OTP sharing in the gaps/confirm flow (or accept "le liya" and
  similar phrasings).

**A5 — Triage screen fully Hinglish in EN mode**
- Files: `src/engines/triage/router.ts` (returns hardcoded Hinglish title + steps, no `lang`
  param), `src/screens/Triage.tsx:20,24` (renders `r.title` / `s.text` directly).
- Repro: seed demo → switch to English → `#/triage`. Title "Paisa gaya hai…" and all steps
  stay Hinglish; only the bottom note is keyed. Step 16's "Triage chrome keyed" covered the
  chrome, not the content.
- Evidence: hunt probe log (`TRIAGE-EN has Hinglish title: true | steps Hinglish: true`).

### Low

**A6 — Guide detail: 5 section headings hardcoded Hinglish in EN mode**
- File: `src/dashboard/GuidePage.tsx:104,110,116,122,128` — "Kaise pehchanein", "Pehle 5
  minute", "Report kaise karein", "Ye mat karein", "Kya saboot rakhein".
- Sibling headings `guideFirst` (line 30) and `guideRelated` (line 134) are keyed — inconsistent.
  Guide body content stays Hinglish by design; only the headings leak.
- Evidence: hunt probe log (`GUIDE-EN h2s Hinglish: [all 5]`).

**A7 — Multi-bank sentence picks the wrong bank (array order, not sentence order)**
- File: `src/engines/understanding/extract.ts:40-42` — `BANKS` lists HDFC first, SBI second;
  `parseBank` returns the first array match, not the first mentioned.
- Repro: "SBI se HDFC account me bees hazaar rupaye gaye" → bank **HDFC** (money left SBI) at
  confidence 0.9. Low because the confirm gate shows the bank and the user can correct it
  there (`ConfirmScreen` correction path exists).
- Evidence: `/tmp/hunt-probe.log`.

**A8 — Mic level meter: AudioContext never resumed (code-level, live check needed)**
- File: `src/voice/VoiceAdapter.ts` — `requestMicAccess()` does `new Ctx()` with no
  `ctx.resume()`. Chrome autoplay policy starts a context created outside a user gesture as
  "suspended" → `getByteTimeDomainData` returns flat values → level bar never moves and the
  meter never sets `heardRef`. Speech recognition itself is a separate path and is unaffected.
- Fix is one line (`await ctx.resume()`). Live verification needs a real mic (see B1).

**A9 — Offline reload fails on the very first visit (no skipWaiting / clients.claim)**
- Files: `public/sw.js` (install/activate/fetch listeners, **no** `skipWaiting()` or
  `clients.claim()`), `src/main.tsx` (registers `/sw.js`, silent `.catch(() => undefined)`).
- Evidence: probe 1 — first visit, then offline reload → body empty (app does not render).
  Probe 4 — after one real reload the SW controls the page (`controller: …/sw.js`) and
  offline reload renders the app ("Offline Ready (PWA)"). So offline works from the 2nd
  real load onward; only the first-visit offline reload fails. Narrow window, but this is a
  panic app — fix with `skipWaiting()` + `clients.claim()`.

**A10 — 390px: 2 buttons render at 41px, under the 44px touch target**
- Home @390×844: the search pill ("Sections, reports, tools dhoondhein…") = 41px tall and
  one icon-only button (empty label) = 41px. All other routes: no horizontal overflow
  (15/15 routes `hOverflow=0`).
- Evidence: hunt probe log (`390 small buttons: ["Sections, reports, tools dhoon:41",":41"]`).

**A11 — 1930 ack placeholder mismatches the real ack format**
- File: `src/i18n.ts:388` — `portalAckPlaceholder: 'E.g.: 1930XXXXXXXX'`. Real 1930 ack
  numbers are 14 digits starting "329" (The Hindu, Aug 2025). Placeholder only; the field
  accepts anything — but it teaches the wrong format.

**A12 — `banks.ts:59` `'अपने बैंक'` fallback bypasses i18n**
- Renders correctly in all 3 locales, but sits outside the i18n system — consistency only.

**A13 — Dead export `DEMO_LABEL`**
- File: `src/demo/seed.ts:6` — defined, used nowhere. Delete.

**A14 — Docker: no HEALTHCHECK / restart policy; local build context includes 152 MB raw data**
- Files: `Dockerfile`, `docker-compose.yml`, `.dockerignore` (covers only node_modules,
  dist, .git). `ml/data/raw` (152 MB) + `tests/shots-local` (31 MB) enter a local build
  context. Judges' clone won't have those dirs (never pushed), so this is local-build only.
  `docker compose up` itself never ran here (no Docker on VM — see B3).

**A15 — Manifest has no 192/512 PNG icons (known gap from Step 4)**
- File: `public/manifest.webmanifest` — only an SVG icon (`sizes: "any"`). Affects the
  Android install prompt. Recorded in Step 4, still open.

---

## Group B — Untestable here

**B1 — Real mic.** Permission grant, level-meter movement, 15s no-speech path, Hindi speech
→ extraction. Never verified live (E2E #2 bug 11, still open). **Who:** Rishabh, on his own
Chrome: Report Fraud → speak "Mere SBI account se kal shaam 7 baje bees hazaar rupaye kat
gaye" → level bar should move, amount ₹20,000. (Also verifies A8's fix.)

**B2 — Real 1930 / bank calls, real complaint filing, real messages, wipe/reset.** Forbidden
in tests; never done. Nothing to verify — do not do these in the fix pass either.

**B3 — `docker compose up` + `nginx -t`.** No Docker/nginx on this VM; do not install. The
judges' run is the test. Files reviewed only (see A14).

**B4 — Crash screen + chunk-load fallback rendering in EN.** No failure ever occurred live.
Code reviewed: `ErrorBoundary` reads language from storage and renders keyed copy
(`src/components/ErrorBoundary.tsx`); chunk recovery exists (`src/components/chunkRecovery.tsx`).
To test: force a chunk failure (block a chunk URL in devtools, or rename a chunk in a local
build) and load the app — his browser or a future probe.

**B5 — Live cold-load time.** E2E #3 saw 5–11s on v7; Step 16 mitigated locally (incidents
515→325ms, vault 155→105ms, care 208→122ms, proof 401→96ms local cold). The VM cannot reach
the live site reliably (tunnel failures), so live load time cannot be re-measured here.

**B6 — The two gov PDF source links in `deadlines.config.ts`.** `cyberpolice.nic.in/Download/
CFCFRMS_FAQ.pdf` and `cybercrime.gov.in/UploadMedia/instructions_citizenreportingcyberfrauds.pdf`
return 000 from this VM (DNS resolves, TCP times out — VM egress block). **Not proven dead.**
The underlying rules are verified current from independent sources: call 1930 immediately,
portal within 24h, bank within 3 working days (RBI limited-liability; RBI link 200,
hdfc.bank.in 200, both checked 28 Nov). **Who:** open both PDF links in his browser and
confirm they load.

**B7 — True 1034px on the live site.** Device browser cannot resize; zoom proxies rejected.
Covered locally instead: 1034×633 and 1034×768, home max scroll — no page/horizontal overflow,
footer visible, no footer text under the dock (screenshot
`tests/shots-local/hunt-1034-maxscroll.png`).

---

## Group C — Non-bugs (looked wrong, are by design or already disproven)

- **C1 — E2E #5 "dock still overlaps content".** Wrong. The Step 17 CSS fixes are in the live
  v9/v10 bundle, and the hunt probe measured zero footer text under the dock at max scroll
  (1034×633: dock 535–589, centered 396–638; footer text fully visible, see screenshot).
  Mid-scroll overlap is by design — the dock floats.
- **C2 — E2E #5 "Mark done needs 3 clicks".** Not an app bug. Button was below the fold;
  one click after scrollIntoView advances it (step18 test, 1034 + 1366). The 8px drift is
  GSAP entrance settling.
- **C3 — E2E #3 observation "Caregiver ON by default".** Not a code default. Persisted
  `localStorage` from E2E #2 in the same browser profile. Fresh-profile default OFF verified
  in E2E #5; unit test pins it.
- **C4 — HDFC numbers 1800 1600 / 1800 2600.** Verified on hdfc.bank.in (Step 16) and live
  200 on 28 Nov. The E2E #3 suspicion was wrong.
- **C5 — SBI "fraud line 1800 11 1109".** Verified on sbi.bank.in: it is SBI's official
  unauthorised-transactions line; the general lines (1800 11 2211 / 1800 425 3800) are
  different numbers for a different purpose.
- **C6 — Voice transcript duplication.** Not a bug. `VoiceAdapter` sends cumulative final text
  on every final event, but `Listen.tsx`/`ReportFlow.tsx:184` **replace** the transcript
  (`onFinal={setTranscript}`), never append.
- **C7 — Vault test failure in Step 10.** Test bug, not Dexie: `getByText('Test SMS')` matched
  the textarea's own value before any save. Do not "fix" Dexie.
- **C8 — 32 Situation Guides, SOS text, Latin-script PDF, Shield sample messages stay
  Hinglish.** By design (Step 16/17/18 boundaries). Only the Triage content (A5) and Guide
  headings (A6) leak because sibling chrome is keyed.
- **C9 — Language option labels (हिंदी).** Native language names, by design (Step 18).
- **C10 — Model "only" 96.22%.** Honest held-out test number (n=1,615); train accuracy 99.90%
  is memorisation, never quoted as quality. Rules stay the verdict.
- **C11 — Lenis not applied.** Its own skill forbids dashboards/app UIs; a panic app must
  never let smooth-scroll delay the 1930 action.
- **C12 — Hunt probe's own Mark-done timeout.** Test bug: the probe searched the EN label
  "Mark done" in HG mode, where the label is "Done mark karein". Not an app bug.
- **C13 — Deadline numbers (1930 ≤48h, portal ≤24h, bank ≤3 working days).** Still current
  per 2026 sources + RBI 200. Only the two gov PDF links are unverifiable from this VM (B6).
- **C14 — E2E #3 "follow-up needs 2 clicks".** Was the dock covering the button; fixed Step 16.

---

## Regression sweep (E2E #1–#6)

| Round | Bugs | Status |
|---|---|---|
| #1 (6 bugs) | all | Fixed Step 6, suite green |
| #2 (12 bugs) | 11 fixed, 1 open | Mic (bug 11) still untested live — B1 |
| #3 (13 bugs) | all 13 | Fixed Step 16, suite green |
| #4 (a–d) | all | Fixed Step 17; verified E2E #5/#6 |
| #5 (1–4) | 1 wrong (C1), 1 not-a-bug (C2), 2 fixed Step 18 | Verified E2E #6 |
| #6 (3 bugs) | all 3 confirmed | A1, A2, A3+A4 |

Plus in this hunt: all 15 routes + `/guide` + `/judge` render with **zero console errors**;
**axe 0** on `/`, `/triage`, `/guide?id=upi-fraud`, `/coach` (EN); 390px all routes no
overflow; 1034×633/768 no overflow, footer reachable; Proof Pack uses real data only (PDF +
ZIP + root-hash QR, disclaimer present); Vault hash chain verifies, tamper test touches a copy
only; Shield model loads with disclosure ("16,128 real messages (SMS + email); held-out test
accuracy 96.2%"); offline PWA works from the 2nd real load (A9 is the only gap); `t()` falls
back dict → EN → key (never blank); no TODO/FIXME/console.* in `src/`; SBI fraud line
verified (C5).

## Evidence index

- `/tmp/hunt-vitest.log` — vitest 61/61, exit 0
- `/tmp/hunt-playwright.log` — full suite 76/76, exit 0
- `/tmp/hunt-probe.log` — engine edge cases (vitest, temp file, deleted after)
- `/tmp/hunt-probe-spec.log` — 1034/390/axe/console/i18n/judge/coach probes (10 passed,
  1 failed = probe's own label bug, C12)
- `/tmp/hunt-probe2.log`, `/tmp/hunt-probe3.log`, `/tmp/hunt-probe4.log` — dock overlap
  (none), SW registration state (activated, controller null on first visit), offline after
  real reload (renders)
- `tests/shots-local/hunt-1034-maxscroll.png` — 1034×633 max scroll, footer clear of dock
- Live: home 200, live chunk `index-nA_yfaVw.js` 200, v9 chunk 404

Temp probe files (`tests/hunt-probe*.spec.ts`, `src/engines/understanding/hunt-probe.test.ts`)
were deleted after the hunt; the suite is back to 76 tests. Nothing pushed, nothing deployed.
