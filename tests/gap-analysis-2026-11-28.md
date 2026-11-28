# RAKSHIO — Failure-Mode / Gap Analysis

**Date:** 2026-11-28 · **Scope:** live v11 (HEAD `3790078d`) + Step 20 pushed, not deployed (HEAD `c76932d0`)
**Method:** hunt only — no fixes, no push, no deploy, no source changes. Read BUILD_LEDGER (Steps 1–20), ml/README.md, THREAT_MODEL.md, PRIVACY.md, hunt lists A1–A15 / B1–B8, live E2E #7, master plan docx; verified by reading code directly and by web search (28 Nov 2026). Live site re-checked by curl (v11: `/` 200, sw.js `rakshio-v3`, model.json 200).
**Sources re-checked 28 Nov 2026:** 1930 ack format (14 digits, starts 329; portal-filed acks start 229); portal within 24h of the 1930 call; RBI 3-working-days zero-liability rule (2017 circular) + its change to 5 calendar days from 1 Jan 2027; Chakshu 30-day window; CFCFRMS ₹5,489 cr / 17.82 lakh figure (PIB, 8 Oct 2025) and its newer values; SpeechRecognition support matrix.

## Counts

| Category | Gaps | Critical | High | Medium | Low |
|---|---|---|---|---|---|
| 1. Product failure | 10 | 0 | 2 | 3 | 5 |
| 2. Technical failure | 7 | 0 | 1 | 3 | 3 |
| 3. Trust / legal / honesty | 8 | 0 | 2 | 3 | 3 |
| 4. Judge / demo failure | 5 | 0 | 1 | 2 | 2 |
| 5. Submission failure | 4 | 0 | 1 | 2 | 1 |
| **Total** | **34** | **0** | **7** | **13** | **14** |

No Critical: the app sends no data anywhere (zero backend, zero keys), so no gap exfiltrates data or breaks the law by itself. The 7 High gaps are the ones that mislead a victim, break the demo's centerpiece, or can fail the Round 2 code check outright.

**Verified passes (not gaps):** 300+ lines of own code (thousands); `.env.example` present, no `.env` in repo; `npm ci --dry-run` passes (lock in sync); no secrets in the working tree (grep clean); live v11 serves correctly.

**Not verifiable from this VM (marked where relevant):** GitHub repo history secret scan (API rate-limited); `docker compose up` / `nginx -t` (no Docker on VM); real mic / real 1930 / real bank calls; the CFCFRMS FAQ PDF the 48h claim cites (returns 000); live cold-load time.

**CONFIRMED** = reproduced or proved by reading the code. **HYPOTHETICAL** = plausible, not proved. Fixed hunt items (A1–A15, B1–B8) are not repeated except where a fix is incomplete or a new failure mode follows from it.

---

## 1. Product failure — a real panicking victim gets stuck or misled

### P1 — HIGH · CONFIRMED — Golden Hour ring restarts from report time when fraud time is unknown
- **Likelihood:** high (fraud time is Unknown whenever the victim can't say when it happened). **Impact:** the victim sees a fresh 60-minute countdown ticking down and believes they still have golden-hour time — for a fraud that happened 2 days ago.
- **Location:** `src/dashboard/GoldenHour.tsx:29` — `const start = incident.fraudAt ? new Date(incident.fraudAt) : new Date(incident.createdAt)`; same fallback in `src/dashboard/Home.tsx:136`. No label distinguishes "from fraud time" from "from report time".
- **Fix:** when `fraudAt` is null, show a "time unknown — report now" state with no countdown ring.

### P2 — HIGH · CONFIRMED — Portal 24h clock is anchored to the wrong event
- **Likelihood:** high (any victim who calls 1930 more than a few hours after the fraud). **Impact:** the clock says the portal window is "Time over" while the real window (24h from the 1930 call) has just opened — or the reverse. The `overdueExplainer` (`src/i18n.ts:114`) states "portal (24h) closes before 1930 (48h)" as fact.
- **Location:** `src/engines/orchestrator/clock.ts` `deadlineStatuses()` measures every deadline from `fraudAt`; `src/engines/ack/ack.ts` `portalDeadline()` measures 24h from `calledAt`. Two anchors for the same deadline; the ack one matches the sources.
- **Fix:** anchor the portal bar to `calledAt` once the ack is saved; before the call, label it "24h from your 1930 call", not a countdown.

### P3 — MEDIUM · CONFIRMED — Bank deadline is wrong in two ways (72h ≠ 3 working days; wrong start point)
- **Likelihood:** certain for any Friday/weekend fraud. **Impact:** a Friday-evening fraud's real window ends Wednesday; the app's 72h clock expires Monday evening — ~2 days early. Direction is conservative (urges faster action) but the number is factually wrong. Also the RBI rule measures 3 working days **from receiving the bank's communication**, not from the fraud; and the rule **changes 1 Jan 2027 to five calendar days from the transaction itself** (frauds up to 31 Dec 2026 only) — the hard-coded value has no expiry.
- **Location:** `src/engines/orchestrator/deadlines.config.ts` — bank `hours: 72`; `src/engines/orchestrator/clock.ts`.
- **Fix:** compute working days properly (skip Sat/Sun) and add an expiry/review date in `deadlines.config.ts`; update for the 2027 rule before submitting.

### P4 — MEDIUM · CONFIRMED — "Multilingual" is Hindi + English only
- **Likelihood:** high for any non-Hindi-speaking victim. **Impact:** a Tamil/Telugu/Bengali/Marathi-only victim gets Hinglish UI and a mic that only listens in hi-IN/en-IN. The master plan says "Hindi or a supported Indian language"; the app supports two.
- **Location:** `src/i18n.ts:7` — `Lang = 'en' | 'hi' | 'hg'`; `src/voice/VoiceAdapter.ts:22` `createListener(lang: 'hi-IN' | 'en-IN')`.
- **Fix:** label honestly "Hindi + English today" in README/deck; add at least one more locale pack, or make mic language follow the device locale.

### P5 — MEDIUM · CONFIRMED — Mic language hardcoded to Hindi in Confirm / Gaps voice inputs
- **Likelihood:** medium (only the correction/gap-answer mics). **Impact:** an English user tapping the mic there gets Hindi recognition, so corrections come back wrong or empty.
- **Location:** `src/screens/shared.tsx` `VoiceInput` — `createListener('hi-IN', …)`; used by `src/screens/Confirm.tsx:98` and `src/screens/Gaps.tsx:78`. The main mic screen follows the UI language; these two don't.
- **Fix:** pass the current language through to `VoiceInput`.

### P6 — LOW · HYPOTHETICAL — No family contact → Care Circle is a dead end
- **Likelihood:** medium (elderly victims living alone, migrants). **Impact:** Care Circle needs a number the user types; no "I have no one to call" branch (no suggestion to call 1930 alone, ask a neighbour, or go to the local police station).
- **Location:** Care flow (`src/screens/Care.tsx`); not verified in code this session — confirm before fixing.
- **Fix:** add a no-contact branch with the 1930-alone path and a "show this card to someone nearby" offline card.

### P7 — LOW · CONFIRMED — Storage-full / private-mode failure is silent
- **Likelihood:** low-medium (low-end phones, private browsing). **Impact:** the app keeps working in memory, data is lost on reload, and nothing warns the victim. The master-plan edge case "warn early" was never implemented.
- **Location:** `src/state/incidents.ts` `write()` and `src/state/store.ts` `saveIncident()` swallow errors (`/* storage full/private mode */`).
- **Fix:** surface a persistent banner the moment a write fails.

### P8 — LOW · CONFIRMED — No multi-debit support
- **Likelihood:** medium (frauds often drain in several debits). **Impact:** a victim with 3 debits must pick one; the bank/portal documents understate the loss. The master plan's data model promised multiple debits + auto-summed total.
- **Location:** incident model — single `amount` field throughout (`src/state/store.ts`, extraction, Proof Pack).
- **Fix:** allow adding extra debit rows that sum into the total.

### P9 — LOW · CONFIRMED — No OCR for screenshots in Shield
- **Likelihood:** high (the scam message usually exists as a screenshot). **Impact:** the victim must retype a long message by hand while panicking; most will skip Shield. The master plan (F5) promised screenshot OCR.
- **Location:** Shield is paste-text only; no OCR/tesseract anywhere in `src/` (grep, 28 Nov).
- **Fix:** add on-device OCR, or until then say plainly in the Shield empty state that screenshots must be typed out.

### P10 — LOW · HYPOTHETICAL — No app PIN / shared-phone protection
- **Likelihood:** low-medium (shared/borrowed family phones). **Impact:** anyone holding the phone can open the Vault and read the incident, amounts, and bank details. THREAT_MODEL.md names the phone lock as the boundary; the plan's shared-phone edge case was never built.
- **Location:** no app PIN anywhere in `src/` (grep, 28 Nov).
- **Fix:** optional 4-digit app PIN gating Vault + Incidents.

---

## 2. Technical failure

### T1 — HIGH · CONFIRMED — SpeechRecognition fails on Firefox, iOS PWA, Brave, in-app browsers, and plain HTTP
- **Likelihood:** high in a judging/demo context. **Impact:** the voice-first centerpiece is dead — and the app never says why. Verified by sources 28 Nov 2026: Firefox has no support (flag only); iOS Safari proper works 14.5+ but **installed PWA / standalone WKWebView is broken**; Brave refuses to implement it; Edge's interface exists but may silently return nothing; Chrome/Edge recognition is **server-based and needs network**; it requires a **secure context** — Docker on a LAN IP (`http://192.168.x.x:3000`) is NOT secure, so mic fails for any judge testing Docker from a phone. `VoiceInput` just hides the mic button when unsupported (`src/screens/shared.tsx:87`), with no message and no "use Chrome" hint.
- **Location:** `src/voice/VoiceAdapter.ts:12` `recognitionSupported()`; `src/screens/shared.tsx:87`.
- **Fix:** on unsupported browsers show one line — "Voice needs Chrome on Android/desktop — type instead"; document the HTTPS/localhost requirement for the Docker demo.

### T2 — MEDIUM · CONFIRMED — Vault file uploads have no size cap or downscaling
- **Likelihood:** medium (phone screenshots are 2–5 MB). **Impact:** full base64 stored in Dexie; a few uploads can blow the IndexedDB quota on a low-end phone, and the failure is an unhandled rejection — the save silently dies.
- **Location:** `src/screens/Vault.tsx` `onFile` — `readAsDataURL`, no size check, no downscale, no try/catch around `addEvidence`.
- **Fix:** downscale images to max 1280px JPEG before storing; reject files over 5 MB with a message.

### T3 — MEDIUM · CONFIRMED — TF.js model: Hinglish invisible, SMS precision 85.9%, lazy chunk can miss offline
- **Likelihood:** high for Hinglish input (the model's own weakness, Step 15). **Impact:** the model scores a Hinglish danger message at 1–3% scam while rules say KHATRA; the disagreement warning exists but only inside Shield. Bundle: 547 KB model + ~1.1 MB TF.js chunk, lazy-loaded; Step 19 A9 residual — lazy chunks fail offline if the reload happens before idle prefetch.
- **Location:** `src/engines/shield/mlModel.ts` (`vocabCoverage`, `modelWarning`); `ml/metrics.json` (test 96.22%, SMS precision 85.9%).
- **Fix:** prefetch the model chunk on first idle; surface the rules-vs-model disagreement on the Home/Shield summary, not only inside Shield.

### T4 — MEDIUM · CONFIRMED — Wipe does not delete caches or unregister the service worker
- **Likelihood:** low (needs a shared phone + a wipe). **Impact:** after a wipe the app shell and cached model still sit in the browser cache and the PWA stays installed — the master plan promises "one-tap wipe: deletes IndexedDB, caches and service-worker storage". What the code does is less.
- **Location:** `src/state/dashboardStore.ts:117` `wipeAll()` = localStorage + Dexie + state reset; no `caches.delete`, no SW unregister anywhere (grep, 28 Nov).
- **Fix:** add cache deletion + SW unregister to `wipeAll`, and say plainly in Settings what wipe does and doesn't do.

### T5 — LOW · CONFIRMED — TTS has no voice check
- **Likelihood:** medium (depends on device). **Impact:** on a device with no Hindi voice installed, the calm card reads Hindi text with an English voice (garbled) or stays silent — for a panicking victim, silence reads as "broken".
- **Location:** `src/voice/VoiceAdapter.ts:145` `speak()` sets `u.lang` but never checks `getVoices()`.
- **Fix:** pick a matching installed voice when available, else fall back to English text or show "voice not available on this device".

### T6 — LOW · HYPOTHETICAL — SW update across a deploy was never tested live
- **Likelihood:** low. **Impact:** a user with the PWA open during a deploy could keep the old shell; `skipWaiting` + `clients.claim` exist in `public/sw.js` (cache `rakshio-v3`) but the cross-deploy update path was never exercised live.
- **Location:** `public/sw.js`.
- **Fix:** test an update from v11 to the next deploy with the PWA open; add a "new version available — reload" toast if it stalls.

### T7 — LOW · CONFIRMED — Docker one-command start never run
- **Likelihood:** unknown until run. **Impact:** a single failure (nginx `try_files` typo, `npm ci` edge, port conflict) fails the Round 2 code check outright. Dockerfile, compose, nginx.conf, `.env.example`, `.dockerignore` all exist; `npm ci --dry-run` passes locally — but no container has ever started.
- **Location:** `Dockerfile`, `docker-compose.yml`, `nginx.conf` (repo root of the app).
- **Fix:** run `docker compose up` once on any machine with Docker before 30 Nov; add a CI smoke test.

---

## 3. Trust / legal / honesty failure

### H1 — HIGH · CONFIRMED — Incident transcript stores unmasked 16-digit card / 12-digit Aadhaar numbers
- **Likelihood:** medium (a victim dictating "mera card number 1234…" is plausible). **Impact:** the full card/Aadhaar number sits in localStorage. PRIVACY.md's claim ("16-digit card and 12-digit Aadhaar numbers keep only the last 4") holds only for Vault evidence text (`redactText`), NOT for the incident transcript. A bare 6-digit OTP with no adjacent keyword ("mera code 482913 hai") is also not masked.
- **Location:** `src/engines/understanding/extract.ts:313` `maskCredentials` masks only 4–6 digit numbers appearing after otp/pin/cvv/password words within 15 non-digit chars; `extract.ts:322-324` stores that as the transcript; `src/dashboard/ReportFlow.tsx:104,157` → `toStored` (`src/state/store.ts`) → localStorage. The Proof PDF does NOT include the transcript (verified — only structured fields), so the leak is confined to on-device storage.
- **Fix:** run the vault-grade redaction (16-digit → last 4, 12-digit → last 4, standalone 6-digit runs) over the transcript before storage.

### H2 — HIGH · CONFIRMED — "1930 ≤ 48 hours" is unverified
- **Likelihood:** certain to be asked by a careful judge. **Impact:** no independent source found states a 48-hour 1930 window; sources say "immediately", "within 30 minutes", "first 1–2 hours / golden hour". The only cited source (CFCFRMS FAQ PDF, `cyberpolice.nic.in/Download/CFCFRMS_FAQ.pdf`) returns 000 from this VM and cannot be fetched. The app presents 48h as an official window with a source link nobody can open — and the framing implies victims HAVE 48h, when the freeze works best in the first 1–2 hours.
- **Location:** `src/engines/orchestrator/deadlines.config.ts` — 1930 `hours: 48`, source = the unreachable PDF, checked 2026-11-27.
- **Fix:** fetch the PDF in a real browser before submitting; if it doesn't say 48h, reframe 1930 as "immediately — best in the first 1–2 hours" and drop the 48h claim.

### H3 — MEDIUM · CONFIRMED — Deck / master-plan figure ₹5,489 crore / 17.82 lakh is stale
- **Likelihood:** high (a judge will search it). **Impact:** the figure is real but 13 months old — it is the 8 Oct 2025 PIB value. Newer official values exist: ₹7,130 cr / 23.02 lakh (2 Dec 2025) and **₹11,158 cr / 32.80 lakh through 30 Jun 2026** (Lok Sabha reply, 21 Jul 2026). Also "saved ≠ returned" — frozen funds still have to be released to victims.
- **Location:** master plan docx (deck claim); the deck PDF itself was grep-checked and does not carry the figure — the stale number lives in the plan/deck narrative, update it wherever it appears.
- **Fix:** update to the latest figure with its date, or drop the figure; never imply victims got the money back.

### H4 — MEDIUM · CONFIRMED — Ack number accepts any 3+ characters; countdown anchor is save-time, not call-time
- **Likelihood:** high (typos under stress). **Impact:** "abc" starts the 24h portal countdown and lands in the Copy Deck and the Proof PDF. Portal-filed acks start 229, 1930 acks start 329 — the field checks neither. If the victim saves the ack hours after the call, the 24h deadline is wrong by that gap.
- **Location:** `src/screens/AckBridge.tsx:56,60,63` — plain input, `disabled={ackNumber.trim().length < 3}`, `calledAt` set at save time.
- **Fix:** validate 14 digits starting 229/329 (warn, don't block, for anything else); anchor `calledAt` to the Coach Done timestamp when present.

### H5 — MEDIUM · CONFIRMED — Bank deadline as stated is factually wrong (see P3)
- **Likelihood / impact:** as P3. **Location:** `deadlines.config.ts` (bank `hours: 72`, source RBI circular). The RBI rule is 3 working days from receiving the bank's communication, not 72h from the fraud — and it expires 31 Dec 2026 in favour of five calendar days.
- **Fix:** same as P3 — working-day computation + expiry/review date in `deadlines.config.ts`.

### H6 — LOW · CONFIRMED — 1860 bank numbers are chargeable; the app doesn't say so
- **Likelihood:** medium (Axis/Kotak users). **Impact:** a victim on a low balance pays per-minute call charges on 1860 numbers while 1800 numbers are toll-free; the app presents all numbers identically as "helpline".
- **Location:** `src/engines/banks/banks.ts:32-33` — Axis 1860 419 5555 / 1860 500 5555, Kotak 1860 266 2666; no disclosure anywhere.
- **Fix:** label 1860 numbers "(call charges apply)".

### H7 — LOW · CONFIRMED — "Looks fine" safe verdict is absolute
- **Likelihood:** medium. **Impact:** a victim told a message "Looks fine" may trust it; the footer mitigation ("no message is ever 100% safe. If in doubt, ask on 1930.") sits below the verdict and is easy to miss.
- **Location:** `src/i18n.ts:144` `shieldSafe: 'Looks fine'`.
- **Fix:** change the verdict to "No red flags found".

### H8 — LOW · HYPOTHETICAL — Wrong extraction → wrong police/bank document
- **Likelihood:** low (the confirm gate + gap questions catch most of it; B1 fixed the parser). **Impact:** if a victim confirms a wrong amount/bank, the Proof PDF states it as fact with no "victim-confirmed" vs "extracted" distinction — a bank officer or police reader can't tell what was verified.
- **Location:** `src/engines/proof/proofpack.ts` (PDF fields) + confirm gate (`src/dashboard/ReportFlow.tsx`).
- **Fix:** mark each PDF field as confirmed-by-victim or as-reported, and add a "check before sharing" line on the Proof page.

---

## 4. Judge / demo failure — what breaks in a 3-minute live demo

### D1 — HIGH · CONFIRMED — Mic dies on the judges' machine (Firefox / iOS PWA / Brave / plain-HTTP Docker)
- **Likelihood:** high if the demo runs on anything but Chrome-over-HTTPS. **Impact:** the demo's centerpiece (voice intake) fails silently in front of judges; the fallback is typing the probe sentence live, which is slow and unimpressive. Same root cause as T1.
- **Location:** demo flow, Report Fraud mic screen.
- **Fix:** record a backup video of the voice flow working; demo live on the Netlify HTTPS link in Chrome (never Docker-over-LAN-IP); keep Judge Mode as the no-mic fallback path.

### D2 — MEDIUM · CONFIRMED — Judge Mode seeding over a real incident confuses the demo
- **Likelihood:** medium (a judge who already created an incident, then taps Judge Mode). **Impact:** the real incident vanishes from Home (still saved, not active) — Step 16 added a confirm and Step 19 A1 names the incident, but the mental model ("demo data replaced my report") is still confusing in a live demo.
- **Location:** `src/dashboard/JudgePage.tsx` / Judge seeding flow.
- **Fix:** make Judge Mode a clearly separate "demo data" sandbox that never touches the active incident.

### D3 — MEDIUM · HYPOTHETICAL — Model chunk slow to load on first Shield open
- **Likelihood:** medium on slow conference Wi-Fi (547 KB model + ~1.1 MB TF.js, lazy). **Impact:** the Shield demo stalls on a spinner; the rules verdict renders first, but the model disclosure line pops in late.
- **Location:** `src/engines/shield/mlModel.ts` (lazy dynamic import).
- **Fix:** preload the model chunk after first paint; keep the rules verdict visible immediately.

### D4 — LOW · CONFIRMED — Seeded demo incident is now 2 days old
- **Likelihood:** certain on a cold open of the live link. **Impact:** the seeded demo (₹20,000, HDFC, 26 Nov 2026 10:16 AM) shows "Time over" on every deadline chip — a judge opening the link cold sees a dead clock, not a golden hour.
- **Location:** Judge Mode seed (`src/dashboard/JudgePage.tsx:21`, seeded fraudAt).
- **Fix:** make the seed relative to "now" (fraud 20 minutes ago) so the demo always shows a live golden hour.

### D5 — LOW · HYPOTHETICAL — A cold judge may not find Judge Mode
- **Likelihood:** low (a Home demo-note link exists and search finds it). **Impact:** the 3-minute script assumes the presenter narrates; a judge clicking alone cold has no obvious "Try the demo" entry point — Judge Mode is not one of the 12 dock items.
- **Location:** Home screen / dock.
- **Fix:** put a visible "Try the demo" entry point on Home.

---

## 5. Submission failure

### S1 — HIGH · CONFIRMED — `docker compose up` never run; the one-command start is untested
- **Likelihood:** unknown until run. **Impact:** the Round 2 code check requires the app to start with one command and show the app on the declared port with no secret keys. Any failure in that path fails the check outright.
- **Location:** `Dockerfile`, `docker-compose.yml`, `nginx.conf`.
- **Fix:** run `docker compose up` once on a Docker machine before 30 Nov and fix whatever breaks; add a CI smoke test.

### S2 — MEDIUM · CONFIRMED — PWA icons are in the live dist but NOT in the repo
- **Likelihood:** certain for a repo-clone run. **Impact:** `public/icon-192.png` + `icon-512.png` are 404 on GitHub main (binary, never pushed — push-files is text-only); the manifest references them, so a judge cloning the repo and running `docker compose up` gets a PWA with missing icons and a broken install prompt. Live v11 has them only via the dist zip.
- **Location:** `public/manifest.webmanifest` references; `public/icon-192.png`, `public/icon-512.png` (local only).
- **Fix:** upload both PNGs via the GitHub web UI before submitting.

### S3 — MEDIUM · HYPOTHETICAL — Deadline compression: upgrade push + deploy + E2E + video + deck all land in the last 48h
- **Likelihood:** medium. **Impact:** submit-once, 30 Nov 11:59 pm IST; the master plan's feature freeze was 29 Nov 2 pm. Any slip in the upgrade coordinator's push compresses the video + dashboard submit into the final hours, with no second attempt.
- **Location:** submission timeline (dashboard `hackos.scaler.com/wispr/dashboard.html`).
- **Fix:** freeze scope now; verify the dashboard's submit flow (whether a partial save exists) without test-submitting.

### S4 — LOW · CONFIRMED (local) / UNTESTABLE (history) — Public-repo secret scan incomplete
- **Likelihood:** low. **Impact:** the working tree is clean (grep, 28 Nov) and the repo was built via text-only push-files, so a secret could only have entered via a pushed file or a web-UI upload (bg photo, deck PDF, screenshots) — but the pushed history was never scanned because the GitHub API is rate-limited from this VM.
- **Location:** repo `r1shabhsharma05/RAKSHIO`, full history.
- **Fix:** run gitleaks on a clone from a machine with API access before submitting.

---

## Top 7 to fix before submitting (ranked)

1. **H1** — mask card/Aadhaar in the incident transcript before storage (privacy; the app's own PRIVACY.md currently over-claims).
2. **S1 + S2** — run `docker compose up` once; upload the two PNG icons to the repo (both gate the code check).
3. **H2** — verify or drop the 48h 1930 claim (a judge will ask for the source).
4. **P1 + P2** — stop the fake golden-hour countdown when fraud time is unknown; re-anchor the portal bar to the 1930 call.
5. **D1 + T1** — demo on Chrome + Netlify HTTPS, never Docker-over-LAN; record a backup voice-flow video.
6. **P3 / H5** — fix the bank deadline (working days, correct start point, 1 Jan 2027 rule change).
7. **H3** — update the ₹5,489 cr figure to the latest official value (₹11,158 cr / 32.80 lakh, 21 Jul 2026) or drop it.
