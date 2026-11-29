<div align="center">

[![Typing SVG](https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=26&pause=1000&color=0369A1&center=true&vCenter=true&width=600&lines=RAKSHIO;Fraud+Golden+Hour+Response+System;Panic+me+bhi%2C+sahi+kadam.)](https://bright-boba-9edf34.netlify.app)

**Voice-first cyber fraud recovery companion for India.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://bright-boba-9edf34.netlify.app)
[![Tests](https://img.shields.io/badge/vitest-26%2F26-4B8BF5?style=for-the-badge)](https://github.com/r1shabhsharma05/RAKSHIO)
[![Playwright](https://img.shields.io/badge/playwright-9%2F9-2EAD33?style=for-the-badge)](https://github.com/r1shabhsharma05/RAKSHIO)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://github.com/r1shabhsharma05/RAKSHIO)
[![Zero backend](https://img.shields.io/badge/backend-none-0369A1?style=for-the-badge)](https://github.com/r1shabhsharma05/RAKSHIO)

### 👉 Try it live: [bright-boba-9edf34.netlify.app](https://bright-boba-9edf34.netlify.app)

</div>

After UPI fraud, an unauthorised debit, a fake customer-care call or an OTP
scam, the victim speaks what happened in Hindi/Hinglish — RAKSHIO extracts
the facts, confirms them back, and walks the victim through the first hour:
stop the loss, call 1930, notify the bank, complete the portal complaint.

Built for Scaler × Wispr Flow **"India Runs on Voice"** — Round 2, Track 5
(Everyday Access). Solo entry, Rishabh.

## Screenshots

| Panic | Incident | Actions |
|---|---|---|
| ![Panic screen — giant mic, 1930 call button](tests/shots/panic.png) | ![Incident card — confirmed facts, timeline](tests/shots/incident.png) | ![Actions — Golden Hour Clock, action queue](tests/shots/actions.png) |

## What RAKSHIO does NOT do

- **It never files a report.** It guides the victim to call 1930 and to file
  at cybercrime.gov.in — it does not call, file, or recover anything itself.
- **It never guarantees recovery or a refund.**
- **It never asks for or stores OTP, PIN, CVV, UPI PIN, card numbers, or
  Aadhaar.** Numbers spoken next to OTP/PIN words are masked before storage.
- **It has no backend, no API keys, no server.** All data stays in the
  browser's localStorage on the victim's own phone.

## Quick Start

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # production build (tsc strict + vite)
npm test        # vitest unit tests (26)
npx playwright test  # smoke flow + axe-core + production checks (9 tests)
npm run preview # serve the production build
```

Requires Node 20+. Speech recognition needs Chrome/Edge (Web Speech API);
without it the app silently offers Text Mode instead of a dead mic button.

## Step 1 — what works (Phase 0–1 of the master plan)

- Panic screen: giant mic, 10-second skippable calm prompt (slow TTS),
  1930 call button, bank/family placeholders labelled Step 2.
- Voice Adapter: SpeechRecognition + SpeechSynthesis behind one interface,
  hi-IN primary / en-IN fallback, silence-restart, Text Mode fallback.
- Understanding Engine: deterministic rules only, no LLM — Hindi number
  words (`bees hazaar` = 20,000, `dedh lakh` = 150,000), Devanagari digits
  and words, 12-digit UTR, bank/UPI-app lexicon, weighted fraud-type
  scorer, date/time words. Every field carries a confidence score; missing
  fields are never guessed.
- Flow: Panic → Listen → Extract → Gap questions (one at a time, "Pata
  nahi" allowed) → Confirmation gate (TTS + large text, card locked until
  amount/time/method are confirmed or marked unknown) → Incident card +
  Panic-to-Proof timeline.
- Golden Hour Clock: live timer, deadlines as data with sources (1930
  best in the first 4 hours, portal within 24h of the 1930 call, bank
  within 3 working days — 5 calendar days from 1 Jan 2027); the Action
  Queue re-orders as deadlines approach.
- 1930 Call Coach: `tel:1930` button, 30-second script from confirmed
  facts, checklist, "Done" logs only that the button was tapped.
- Demo aid: "Demo data bharo (₹20,000 UPI scenario)" fills the seeded
  story so the loop runs without a mic.

## Step 2 — what works (Phase 2 differentiators)

- **Evidence Vault:** IndexedDB + SHA-256 hash chain + redaction + Verify
  screen. Tamper test turns the chain red and names the broken record.
- **Ack Bridge:** 1930 acknowledgement number + 24-hour portal countdown +
  field-by-field Portal Copy Deck.
- **Smart Triage Router:** lost money → 1930/bank/portal; attempted fraud,
  no loss → Chakshu (Sanchar Saathi, 30 days).
- **Second-Scam Shield 2.0:** 12 weighted red-flag rules + Truth Card.
  50-message test set: **50/50 (100%)**, target was 90%.
- **Bank Alert Kit:** 10 banks, helplines verified 2026-11-27; block steps;
  pre-filled draft (review before sending — RAKSHIO never sends it);
  reference-number field; NPCI link.
- **Care Circle:** consent-first SOS card, WhatsApp deep link (number never
  stored), offline QR SOS card.
- **Bilingual Proof Pack:** Latin-script Hinglish PDF + ZIP + root-hash QR.
- **Judge Mode:** seeded ₹20,000 scenario, one button, no mic.
- **Caregiver Mode:** badge on every screen, records labelled.

## Step 3 — proof

- Vitest: 21 tests (understanding 12, shield 50-message set, vault 3,
  triage 4) — `npm test`.
- Playwright smoke flow (real Chromium): demo → confirm gate → incident
  card → Golden Hour Clock → Vault add/verify/tamper → back; plus Shield
  Truth Card — `npx playwright test`. axe-core: 0 violations on Panic and
  Incident screens. Production spec adds: offline reload via service
  worker, corrupt-storage fallback to Panic, lazy Proof load + PDF
  download + toast, Ack save/copy toasts, keyboard-focusable mic,
  render-crash fallback (fault injection).
- Docs: `docs/PRIVACY.md`, `docs/THREAT_MODEL.md`, `docs/DEMO.md` (exact
  3-minute script for 29 Nov), `docs/decisions/` (3 ADRs),
  `docs/RAKSHIO-pitch-deck.pdf` (8 slides; source `.html`, export via
  `node scripts/export-deck.mjs`).

## Step 4 — production upgrade (27 Nov)

- **Offline PWA:** service worker (`public/sw.js`, versioned cache) — app
  shell loads offline after the first visit; updates never break the panic
  path mid-session. Manifest has a stable `id`.
- **Code-splitting:** Vault, Proof and Care load on demand (React.lazy).
  First-load JS 1,287 kB → 656 kB (−49%; gzip 456 → 213 kB); the heavy
  Proof Pack (pdf-lib) only loads when opened.
- **Custom RAKSHIO theme:** Astryx `defineTheme` on the Calm palette —
  secondary buttons finally read as tappable, not disabled.
- **Error boundary + toasts + skeletons:** a render crash shows a calm
  fallback with 1930 one tap away; every save/download/copy confirms with
  a toast; Extracting and lazy screens show skeletons.
- **Polish:** inline styles 44 → 0 (classes + typed components), helper
  text at the 18px Calm minimum, dead buttons removed from Panic, OG/Twitter
  meta, shield favicon. TypeScript `strict: true`, zero `any`.
- Stack: React 19 + TypeScript + Vite — no plain-HTML pages; index.html is
  only the Vite entry shell.

## Step 5 — Damir unslop pass (27 Nov, "kill ai gradient")

- **Verdict: light slop.** Audit against the unslop signs list found one
  real sign — a blue glow halo on the giant mic button — plus small
  copy/type/motion nits. No gradients anywhere, no emoji, no hype copy.
- **Color:** mic glow (`rgba(3,105,161,0.35)` shadow) → soft neutral
  shadow; toast shadow likewise neutralised. The mic keeps prominence
  through size + solid Calm blue, not glow.
- **Copy:** "Aap safe hain." → "Aap safe hain" (headline, no trailing
  period); "Step 2 tools" → "Madad ke tools" (build-phase jargon out of
  the UI).
- **Type:** wordmark and deadline figures 800 → 700 (700 kept on buttons
  and values — legibility for elderly victims, deliberate).
- **Motion:** skeleton shimmer loop removed; loading bars are static now.
- Direction kept from Step 4: calm, exact, a little warm; help-desk
  counter world; moments = giant mic + Golden Hour Clock; signature = the
  permanent honest banner.
- Evidence: build green, vitest 26/26, Playwright 9/9, axe 0 violations;
  fresh screenshots confirm the halo is gone.

## Step 6 — dashboard rebuild (27 Nov, master-prompt + live-E2E fixes)

- **What:** the mobile-first panic app became the dark desktop dashboard
  from the approved screenshot — fixed 224px sidebar, 68px header, 12
  real routes (HashRouter, so browser Back works everywhere), Home with
  all widgets fed by real saved data, multi-incident dashboard with
  search/filter/statuses, Follow-up Guardian (1h/24h/3d/7d + .ics) and a
  Settings page. The panic flow (Panic/Listen/Gaps/Confirm) is intact as
  the Report Fraud experience; engines untouched.
- **Stack kept:** React 19 + TypeScript + Vite (no downgrade to 18).
  Added: Tailwind (utilities only, no preflight), React Router, Zustand,
  Framer Motion, Recharts, Lucide. Hand-written service worker kept
  (`rakshio-v1`); Astryx theme kept, adapted to the dark palette.
- **Six live-E2E bugs fixed** (real-Chrome walk of the Step 4 live site,
  each pinned by a Playwright test): (1) Triage + Judge had no back
  button and browser Back exited the app — both have Wapas now, routes
  are real; (2) Bank Kit draft kept saying HDFC after switching to SBI —
  the draft now follows the selected bank, and the reference-number field
  has an explicit Save button + confirmation; (3) Caregiver mode had no
  visible effect — now a badge in Panic + header, "Caregiver ne bhara
  hai" on the incident card, "(caregiver)" on vault rows; (4) Golden Hour
  Clock confused with demo data — every deadline now shows its window
  (1930 ≤48h, portal ≤24h, bank ≤3 working days) plus an explainer when
  one is overdue; (5) timeline date was mixed-script ("27 नव॰, 03:55
  pm") — now `en-IN` everywhere; the calm-prompt countdown moved out of
  the button label into its own text, and the ticking lives in a child
  component so the mic button never re-renders per second; (6) offline
  PWA reload verified by the suite's offline test — service worker
  serves the report screen with the network off. A 7th flaw found in
  post-push verification: after the report flow, Home opened scrolled
  down and the sticky header clipped the honest banner — fixed with
  ScrollToTop on every route change, test-pinned.
- **Two real bugs found by the suite itself:** a Zustand selector
  (`s.followups[id] ?? {}`) returned a fresh object on every snapshot,
  looping React to error #185 and crashing every page with follow-ups —
  fixed with a module-level cached empty object. And axe caught Astryx's
  layered `p`/`small` rules painting dark text on dark cards, plus
  secondary buttons inheriting white text on their light-blue background
  — fixed with un-layered overrides in the dark scopes.
- **Cost:** first-load JS 655.74 kB → 983.20 kB (gzip 318.96 kB) — the
  shell (router + zustand + framer-motion + lucide + Dexie); charts
  (440 kB) and proof pack (517.51 kB) stay lazy and never block paint.
- Evidence: build green, vitest 26/26, Playwright **29/29** (dashboard
  18/18 incl. the 5 fix tests + scroll-reset test, smoke 2/2, production incl. offline
  reload, shots, all-screens), axe 0 violations on home, incidents,
  Panic and Incident screens; mobile 390 no horizontal scroll.

## Step 7 — unslop pass on the dashboard (27 Nov, Damir skill)

- **Verdict: LIGHT SLOP** — direction from the existing brand (calm, exact, a little warm; night-desk incident file), palette and layout kept.
- **Fixed:** honest banner showed twice on every tool page (once from the Shell, once from each flow screen; Gaps had it 3x) — now once, owned by the Shell; Vault's evidence-type select rendered as a white bar — now dark like every other input; Incidents pie was one tiny wedge in an empty card — now a ranked status list with thin bars, bar label un-rotated ("OTP dhokha"); wordy search placeholder → "Search"; hero + stat numbers 800 → 700.
- **Kept deliberately:** green/purple Quick Action buttons (the approved photo's design), bold hero, ✓/✗ text status marks. No gradients, glows, pulse, shimmer, emoji, or exclamation marks anywhere.
- Evidence: build green, vitest 26/26, Playwright **32/32** (dashboard 20/20 incl. 2 new unslop tests), axe 0; vault + incidents screenshots re-taken after the fix and read.

## Step 8 — GSAP Home entrance + Lenis ruling (27 Nov)

- **GSAP was already in the app** (Actions, Incident, ReportFlow — 220ms crossfades). The gap was Home: no entrance animation at all. Added the same pattern to `src/dashboard/Home.tsx`: 220ms fade+rise per card, 40ms stagger, transform+opacity only, skipped under reduced motion.
- **Lenis NOT applied — its own skill forbids dashboards/app UIs** ("Never inside app dashboards"), and this is a panic app where native scroll must never delay the 1930 action.
- Evidence: build green, tsc clean, vitest 26/26, Playwright dashboard **21/21** (incl. new gsap test: cards end at opacity 1; reduced motion skips the entrance); Home screenshot read.

## Step 10 — Glassy dashboard + Step 9 fixes (27 Nov)

- **Design replaced, data kept.** The 21st.dev GlassyDashboard component (verbatim, `src/components/ui/glassy-dashboard.tsx`) replaces the old dark dashboard chrome: top pill bar (brand, search, language, Caregiver badge, Offline Ready pill, theme toggle, settings), 12-icon side dock, 5-item bottom dock, glass stage, GSAP route transitions, Manrope, light/dark themes (auto-detect, toggle in the top bar). Old `Shell.tsx` deleted. Background photo is a local copy (`public/rakshio-bg.jpg`) so the offline PWA keeps the look. Every number on screen is real saved data or the seeded ₹20,000 demo — no sample e-commerce data.
- **Language ×3:** English / Hindi (full Devanagari) / Hinglish — every dashboard string, default Hinglish; speech recognition is Hindi + English only (hi/hg UI → hi-IN, en UI → en-IN — the app says so in Settings, it never claims wider language coverage) and degrades to text mode with a reason where recognition is unsupported (Firefox, iOS PWA, Brave, in-app browsers, plain HTTP). The select's options are styled dark so they read on Windows Chrome. Panic-flow strings stay Hinglish by design.
- **TTS never speaks alone:** calm card and Confirm readback are tap-only buttons now ("Suniye" / "Summary suniye").
- **Mic fixed:** permission prompt first (getUserMedia), live level meter from real mic data only, 15s no-speech window with keep-listening + Retry, distinct guidance per error (permission / network / no mic / no speech). Real-mic test still needs Rishabh on his own Chrome.
- **Situation Guide engine** (`src/engines/guide/`): deterministic on-device rules for 14 fraud situations — never called AI/ML/model anywhere. Wired after extraction, on `/guide`, and from the Shield Truth Card.
- **Sidebar fixed (live probe):** the 7 gated sections no longer show the identical "Pehle incident banayein" panel — each empty state is section-specific (what the tool does + preview + CTA). SW cache `rakshio-v2`; lazy-chunk failure now shows a reload action instead of a blank.
- **Axe/mobile fixes:** coloured buttons got white text that actually wins over the glassy CSS + deeper backgrounds (4.5:1); 390px overflow fixed (status pill, brand subtitle, top-bar Settings link hidden ≤760px — Caregiver pill stays, Settings lives in the bottom dock).
- Evidence: build green, vitest **32/32**, Playwright dashboard **29/29**, axe 0; light/dark home, empty state, Guide, Settings, mobile screenshots read. NOT deployed — live still serves Step 8.

## Step 11 — true-black dark mode + filled pages (27 Nov)

- **Dark mode is now true black, not blue.** Every dark neutral is black/grey: app `#000000`, cards `#111111`, elevated `#161616`, borders `#262626`; background photo dimmed to near-black with a flat black scrim. Accents (blue primary, red, teal, amber) stay. Light theme unchanged. The page headings were still dim blue (they sit outside the dark flow scope) — now white in dark, pinned by test.
- **Situation Guide page, filled.** Golden-hour strip first (1930 call, Bank Kit, portal link); search + category filters with counts (Sabhi 14, Paisa gaya 9, Paisa nahi gaya 1, Account 3, Call/Message 1); 3 most common pinned; every guide is a card with category, time note ("Samay kyun zaroori hai" — official windows only), recognition signs, and first step visible before clicking. Detail shows all 5 sections + related guides.
- **Every empty page, filled.** All 7 gated tools now show a "Kya yaad rakhein" checklist; Bank's empty state previews verified helplines (SBI, HDFC, ICICI, Axis — tel: links). Home's no-incident widgets teach the flow (clock "why", incident-card preview, 5-step Action Plan preview, Vault/Progress/Follow-up explainers). Incidents empty adds how-to-start steps + a Situation Guide link.
- Evidence: build green, vitest **33/33**, Playwright dashboard **32/32**, axe 0 on home + incidents + guide (light) and dark home; dark/light home, guide list + detail, bank + actions empty states, mobile 390 screenshots read. NOT deployed — live still serves Step 8.

## Step 12 — normal type scale (27 Nov)

- **Fonts are normal size now.** User call: text looked far too big. Measured before: root 18px (old Calm minimum), page headings 48px, hero 45px, body 18px. First pass: base 16px, hero 32px, page headings ≤32px, card titles 15–16px, body 16px, buttons 16px. Second pass (live E2E probe still called it oversized): hero 28px, view-head max 28px, buttons 15px, stat numbers 22px — touch targets still 48px tall. Glassy display clamps pulled down too (view-head max 49px → 28px, balance number max 57px → 34px). No layout, colour, content, route, or feature changed; pinned by a test (root 16px, headings ≤32px at 1440 + 390).
- **12 live-E2E bugs fixed in the same change.** Extraction: "7 baje bees hazaar" no longer reads ₹7 — time expressions are stripped before amount parsing, Hindi number words parse strictly (vitest on the exact sentence → ₹20,000). Languages: dashboard chrome is now fully translated — 221 keys × English/Hindi/Hinglish (Home, shell, FollowUp, Settings, empty states, Incidents); panic flow stays Hinglish by design. Light mode: glass panels raised to 78–92% opacity so text reads on the photo. Golden Hour text is deadline-aware (no more "deadlines still open" next to a "Samay khatm" chip). Coach Done toasts + logs visibly. Tamper test runs on a copy — the real evidence chain stays intact. Layout: scroll padding clears the bottom dock, flow widened, exactly one H1 per page. Shield shows an OTP info note without inflating the score. Settings label spacing fixed. Judge Mode is searchable, routable (#/judge), and linked from Home — no 13th dock item. Voice/mic live test still needs Rishabh on his own Chrome.
- Evidence: build green, vitest **37/37**, Playwright dashboard **41/41**, axe 0 in-suite (light + dark); verification screenshots read (home/bank 1366 light + dark, home 390 light + dark). NOT deployed — live still serves v6.

## Step 13 — Situation Guide: 32 situations (27 Nov)

- **18 new situations, 14 → 32.** Courier/parcel scam, lottery/prize, electricity-bill threat, matrimonial, romance/dating, fake tech-support pop-up, sextortion (video-call blackmail), card reward-points/card-block, OLX buyer, UPI collect-request, delivery-fee/address-update, crypto/fake trading app, fake visa agent, fake rental listing, gift-card, part-time task scam, fake admission/scholarship, fake travel booking. Every new guide has the same full structure (recognition, first 5 minutes, 1930/bank/portal steps, what NOT to do, evidence) and time notes use only the official windows. Most-common row is six now (UPI fraud, OTP, fake customer care, digital arrest, courier, task scam). Counts: Sabhi 32, Paisa gaya 25, Paisa nahi gaya 1, Account 4, Call/Message 2. Shield Truth Card links improved too: courier → courier guide, prize-lottery → lottery guide, UPI collect → collect-request guide. No layout, colour, font, or other feature changed; still a deterministic on-device engine — no model, no AI.
- Evidence: build green, vitest **37/37**, Playwright dashboard **42/42**, axe 0 in-suite; guide list + courier detail screenshots read (1440 + 390, no overflow). NOT deployed — live still serves v6.

## Step 14 — trained TF.js model on real SMS spam data (27 Nov)

- **Genuinely trained, on real labeled data.** User call: TF.js trained model banao, internet/Hugging Face/Kaggle se dataset leke aao. Dataset: `jngb-labs/sms-spam` (Hugging Face, UCI SMS Spam Collection deduplicated) — 5,159 real rows, 4,517 ham / 642 spam, SHA-verified, license allows redistribution (full terms in `ml/README.md`). Model: binary bag-of-words (1,500-token vocab from the training split only) → Dense(32, relu) → Dense(1, sigmoid), seeded 80/10/10 split, trained on CPU with `npm run train` (see `ml/`). Shipped as one 264 KB `model.json` — standard TF.js artifact, no binary shard.
- **Real held-out test metrics (n = 517): accuracy 98.3%, precision 98.3%, recall 87.9%.** Those are the numbers the UI quotes, pinned by a vitest check that re-evaluates the shipped model on the same held-out split.
- **Shield screen only, extra signal only.** The TF.js model loads lazily on first check (never on first load), runs fully on-device, and shows its score next to the rules verdict with an honest disclosure (dataset + size + test accuracy + "rules are still the explanation, model never overrides flags"). The 16-rules engine is unchanged. The 32 Situation Guides are guides, NOT training classes — the model was not trained on them.
- **Honest limits, stated in the UI and `ml/README.md`:** English SMS spam from 2011 — it does not cover digital arrest, UPI collect, crypto, task scams, or other modern Indian fraud; Hinglish coverage is none (Hinglish words are out-of-vocabulary — the Hinglish danger example scores 1% safe from the model while the rules correctly say KHATRA); recall is the weak side (87.9%), so a low model score is not proof a message is safe. Rejected datasets and why are recorded in `ml/README.md` (synthetic, gated, hand-written-only, unclear provenance; Kaggle not used — no token).
- Evidence: build green, vitest **39/39**, Playwright dashboard **42/43** (1 failure is the step-12 light-mode flake — passes alone right after, no .db-card CSS touched), axe 0 on Shield; Shield verdict + model score screenshots read. Also fixed in this step: the primary button's pre-existing 2.71:1 axe contrast failure on Shield (white text restored, 5.2:1 light / 5.9:1 dark). NOT deployed — live still serves v6.

## Step 15 — more data, retrained model, 99% target NOT reached (27 Nov)

- **More real data, merged.** User call: data badhao, 99% accuracy lao, datasets aur situations ke liye train karo. Three real labeled sources, all license-checked (full provenance + SHAs in `ml/README.md`): UCI SMS Spam (5,159) + Enron spam emails (seeded sample 6,000 of 33,716) + phishing emails (seeded sample 5,000 of 18,650, LGPL-3.0) = **16,128 rows** after global dedupe before the seeded stratified 80/10/10 split (train 12,902 / val 1,611 / test 1,615). Rejected with reasons: CloveAI india-spam-sms (templated — 5,586 distinct masked texts in 20,010 rows), Shade63 multiclass (no source/license, reads generated), dbarbedillo (machine-translated UCI), David-Egea + FredZhang7 (same data re-merged), plus the Step 14 rejects.
- **Advanced model.** Per-source vocab union (top 1,500 SMS + top 2,500 email tokens = 3,108) → Dense(32, relu) → Dropout(0.2) → sigmoid; threshold 0.7 tuned on validation only. Shipped as one 547 KB `model.json`. Three training runs on the same split, selection by validation only: run #1 (merged vocab, 20 epochs) 95.85%; **run #2 kept, 96.22%**; run #3 (+ word bigrams) 95.79% — reverted, run #2 restored byte-identical.
- **Real held-out test metrics (n = 1,615): accuracy 96.22%, precision 95.12%, recall 93.12%. Train 99.90%, val 95.84%. Per-source: SMS 96.50%, Enron 96.67%, phishing 95.40%. 99% NOT reached** — train 99.9% vs val 95.8% is memorization (val flat from epoch 1), and cross-domain conflict makes the merged model weaker on SMS than the Step 14 SMS-only model (96.50% vs 98.26%). That trade-off is stated in `ml/README.md`, not hidden. No split re-rolled, no test row trained on.
- **Situations.** No real labeled multi-class fraud dataset exists, so the model stays binary scam/safe. Coverage is a keyword proxy over the 5,331 spam rows: covered (≥50) phishing-link, investment, loan-app, tech-support, lottery, romance, refund; thin (1–49) digital-arrest, UPI fraud, card-reward, visa, task, courier, gift-card, travel, customer-care, OTP, sextortion, OLX, electricity, matrimonial, scholarship, crypto, KYC, SIM-swap; none (0) QR scam, UPI collect, delivery-fee, rental, remote-access. Rules remain the primary defence there.
- Evidence: build green (8.12s), vitest **39/39**, Playwright dashboard **43/43** + temporary step-15 Shield spec 1/1 with axe 0 on Shield; screenshot read (lottery message, KHATRA verdict, model score + new disclosure). NOT deployed — live still serves v6.

## Step 16 — all 13 live E2E #3 bugs fixed (28 Nov)

- **Model false negative (CRITICAL).** `vocabCoverage()` + `modelWarning()` in `mlModel.ts`: when rules say danger and the model scores <0.5 (or vice versa) a red warning shows — "Model aur rules alag bol rahe hain — rules ko mano. Model English SMS/email par train hua tha…" — plus an amber low-coverage note when most words are outside the model's English vocab. Score stays visible, never fudged or hidden; rules stay the verdict. Pinned with the exact sentence "Turant OTP batao, warna account band ho jayega" (real model ~3% scam) in vitest + Playwright.
- **English incomplete.** ~190 new i18n keys × EN/HI/HG: clock, incident card, snapshot, and Coach/Bank/Portal/Vault/Shield/Care/Proof/Actions/Triage/Confirm/Gaps/Judge chrome now translate. Engine-generated content stays Hinglish by design (1930 script, bank draft, portal deck, SOS text, guide content, rule truth/advice). Playwright switches to en and asserts the clock, the incident card, and Coach + Bank bodies.
- **Top-bar overlap at 1366px.** Measured: with caregiver ON the actions row (~460px) overflowed its `1fr` cell (~421px) under the search pill. Grid is now `minmax(0, 1fr) minmax(200px, 340px) auto`; two-row layout also at ≤1060px. Bounding-box assertion with caregiver ON at 1366px + 390px.
- **Bottom dock overlap.** Stage floor 605→360px; footer padding-left 34px clears the side dock; side dock capped wrap-relative (`max-block-size: calc(100% - clamp(66px, 16vh, 153px) - 6px)`) with internal scroll. Root cause, measured: the last 6px of page scroll was the SIDE dock (bottom at 639px on a 633px viewport), not the stage. Test pins page fit at 1366×633 and the Shield card clearing the dock at end of scroll. Mid-scroll the floating dock still passes over content by design — only end-of-scroll clearance is guaranteed.
- **Guide orphaned.** 13th side-dock icon (BookOpen, after /proof); the 12 tool sections stay 12. Search aliases added — "guide", "situations", "scam guide", "fraud guide" all find it.
- **Dark true black.** Photo `brightness(.30)` → `.12`, scrim 62% → 82%. Test pins scrim alpha ≥0.8 and photo brightness ≤0.2 in dark mode + axe 0.
- **Slow loads.** Only the Incidents chunk was lazy; Vault/Care/Proof chunks loaded only after navigation. Shared loaders + idle prefetch on App + hover/focus preload on dock links. Local cold timings after prefetch: incidents 325ms, vault 105ms, care 122ms, proof 96ms (was 515/155/208/401ms). The live 5–11s was cold CDN + 1MB bundle parse, mitigated not eliminated. No fake loading states.
- **Duplicate titles.** Page-level h2s removed where they repeat the shell H1; kept where the text differs and on report-flow screens (Judge gets its heading back only inside the report flow, via a `showTitle` prop — on #/judge the shell H1 already says it). The two Step 10 tests that pinned the removed card h2s now assert the shell h1 + card aria-label.
- **Confirm gate: Bank is the 4th question** ("Konsa bank hai?", summary adds a `Bank {name}.` line; "Teeno sawaal" → "Chaaro sawaal"). Unit + Playwright pinned.
- **HDFC numbers verified, not changed.** Checked live on HDFC Bank's official site (hdfc.bank.in/contact-us/customer-care, 28 Nov 2026): 1800 1600 / 1800 2600 are HDFC's only published customer-care numbers — the E2E suspicion was wrong. Source + date recorded in `banks.ts`.
- **Follow-up Mark done.** Root cause was bug 4 (the dock covered the button), not the state update; one click now advances, existing test passes.
- **"10second" → "10 second"** (template literal in Panic.tsx).
- **Judge seed warns first.** Two-step confirm naming the current active incident ("old incident stays saved"); active incident shown on the page. Caregiver default was already OFF — the E2E "ON by default" was a persisted setting from the earlier E2E run in the same browser profile, not a code default; unit test asserts fresh defaults OFF.
- Also fixed: three copy regressions the suite caught while keying (Shield example labels, Coach Done wording, tamper "surakshit hain" — all restored verbatim).
- Evidence: build green (7.32s), vitest **49/49**, Playwright dashboard **43/43** + new `tests/step16.spec.ts` **8/8** = **51/51** (3.3m, axe 0); screenshots read (dark home true black + top bar fits, Shield danger with the red disagreement warning and the card clearing the dock, Guide with 32 situations). Secret scan clean. NOT deployed — live still serves v7; deploy needs his word.

## Step 17 — all live E2E #4 findings fixed (28 Nov)

- **Full English (user's word: "English bhi poora").** Supersedes Step 16's "engine content stays Hinglish" line. ~120 new i18n keys × EN/HI/HG, `t()` wired through: Report flow (calm card "You are safe", countdown, mic screen, all mic errors, Confirm read-back), Shield result card (all 16 rule explanations, Truth, Advice, OTP note — `analyzeShield(text, lang)`, default HG strings byte-identical), Coach 1930 script (keyed sentences; the when-line rebuilt from the stored Date — EN "yesterday at 10 AM" — and used in the checklist Time row too), bank draft + block steps (`{en, hg}` per bank), Portal Copy Deck (labels, values, date value). Settings note rewritten — the app follows the chosen language everywhere now. Model line reworded to neutral "scored this as safe/a scam". Screenshots read: report-en-1366, shield-en, coach-en.
- **1034px Mark done.** Root cause, measured in Playwright: with the button parked at the stage viewport's bottom edge the floating dock covered its bottom ~29px, so one click hit a dock link, not the button. Fix: `scroll-padding-bottom: 40px` on `.gd-stage-scroll` so scroll-into-view never parks a target under the dock. Test parks the button at the bottom edge and asserts one click advances.
- **1034px footer.** Root cause, measured: at 1034×633 the page overflowed by exactly 45px because the stage fit `calc(100svh - 165px)` assumes the one-row top bar, while below 1060px the top bar is two rows (~107px) — and `overscroll-behavior: contain` blocked the page scroll. Fix: `calc(100svh - 212px)` in the ≤1060px media query. Test pins page overflow ≤ 0 and the footer fully in view at 1034×633 and 1034×768. Screenshot read: home-1034-footer.
- **Caregiver default OFF.** No code change — pinned by unit test (`DEFAULT_SETTINGS.caregiver === false`) + the Step 16 fresh-profile Playwright test. Live verification stays impossible without wipe (forbidden) — pinned by tests, NOT claimed live-verified.
- **Bonus fix** the new axe test caught (pre-existing): mic button label was dark-on-blue (2.71:1) — white now (5.9:1 light, 5.6:1 dark). Known pre-existing, NOT fixed: the dark listening-state mic (#f87171 bg, ~2.7:1) is out of scope.
- **Out of scope:** the 32 Situation Guides stay Hinglish (long-form content, E2E did not flag them); SOS text and the Latin-script PDF stay Hinglish by design.
- Evidence: build green (7.60s), vitest **54/54** (13 files, +5 Step 17), Playwright **59/59** across the full suite (dashboard 43 + step16 8 + step17 6 + smoke 2 + production 6 + all-screens 1, axe 0). Secret scan clean. NOT deployed — live still serves v8; deploy needs his word.

## Step 18 — all live E2E #5 findings fixed + full sweep + Docker (28 Nov)

- **Incident detail page English (real Step 17 miss).** 40 new i18n keys × EN/HI/HG wired through the detail page (it had no language at all): card title, Amount/When/How/Bank/UTR/Fraud type, OTP-shared alert, masked-credentials note, guide section, Panic-to-Proof timeline (when-line rebuilt from the stored Date), next-steps button, all 7 tool buttons, reset link. Leftovers fixed too: "Naya report shuru karein" button, toast dismiss label, Care SOS preview (keyed, so an English SOS goes to family). Screenshot read: incident-detail-en.
- **Mark done needs 3 clicks — NOT an app bug.** Measured at true 1034×633: the button sits below the fold (viewport y ≈ 2832 in a 633px viewport), so unscrolled clicks land on `<html>`; scrolled into view, ONE raw click advances first try. The 8px drift is the GSAP entrance settling, not a moving target. Pinned by test (scroll into view, one click, advances).
- **Dock overlap at max scroll — NOT an app bug.** Re-diagnosed, not re-fixed: both Step 17 CSS fixes ARE in the live v9 bundle (verified in live `index-Srw5Lu4-.js`). Measured at true widths: at max stage scroll the last content bottom clears the dock top by 67px at 1034/1366/1920. The E2E observations were mid-scroll states (by design) and a page-scroll that never moves the stage. Pinned by bounding-box assertions at 1034/1097/1366/1920. Screenshots read: home-1034-maxscroll, home-1366-maxscroll.
- **English does not survive a reload (found by the full sweep — biggest extra bug).** `loadSettings()` ran the Step 10 migration on EVERY load, rewriting stored `'en'` to `'hg'` — so the English option could never stick past a reload. Migration removed. Pinned by unit + Playwright (switch to English, reload, English stays).
- **More sweep fixes:** chunk-load fallback and crash screen were fully hardcoded Hinglish — both keyed (the crash screen reads the language from storage directly, so it renders even if the store is down). Boundaries: the 32 Situation Guides stay Hinglish; the Latin-script PDF stays Hinglish by design; the .ics file content stays Hinglish.
- **Docker (Round 2 code instructions).** Multi-stage `Dockerfile` (node:20-alpine build → nginx:alpine on port 3000, SPA fallback), `nginx.conf`, `docker-compose.yml` (service `app`, 3000:3000), `.env.example` (app uses NO env vars and NO secret keys — placeholder only), `.dockerignore`. Verified without Docker (not installed on this VM): build green, dist served on port 3000, `/` + asset + model.json all 200. Honest limit: `docker compose up` was NOT run here — the judges' run is the remaining untested step. The 300+ lines of own code requirement is already satisfied. **Mic note:** the demo must run on Chrome over HTTPS (Netlify) — speech recognition is network-backed and unavailable on Firefox, iOS PWA, Brave, in-app browsers and plain-HTTP Docker, so a Docker-over-LAN demo loses the mic; the app degrades to text mode and says why.
- **Full-regression sweep: 13 stale/flaky tests found and fixed in the same pass.** The first full-suite run read as "64 passed" only because a `| tail -6` pipe hid the "11 failed" line (and returned tail's exit 0). None is a Step 18 app regression: 6 tests answered 3 confirm-gate questions when the gate has had 4 since Step 16 (Bank); 3 clock tests assumed the seeded demo is "~30h old" but its age depends on the time of day (parses as yesterday 10:00 browser time — pinned to exactly 30h in the tests now); 1 Step 15 test still expected the pre-Step-17 model line ("model ko ye lagta hai"); 1 copy test expected the old "Copy ho gaya" toast (now keyed "Copy hua: {label}"); and a second full run surfaced 2 lazy-heading strict-mode races (substring heading matched the "…khul raha hai…" loading heading while the chunk loaded — fixed with exact heading names). All 13 re-run green individually.
- Evidence: build green (7.42s), vitest **61/61** (14 files, +7 Step 18), Playwright full suite **76/76 passed (5.9m), 0 failed**, axe 0 on incident detail in English. Secret scan clean. NOT deployed — live still serves v9; deploy needs his word.

## Step 19 — full bug hunt, all 15 fixed in one pass (28 Nov)

- **A1 Judge confirm on #/report names the active incident.** ReportFlow now passes `active` to JudgeScreen (same as JudgePage). Screenshot read: step19-a1-judge-confirm.
- **A2 Coach Done no longer logs a call tap.** Separate `logCoachDone` sets `coachDoneAt`; the Proof PDF still reads `callTappedAt` only, so it claims a call tap only when the call button was actually tapped. Honest limit: pinned by a store assertion, not a PDF byte check — pdf-lib Flate-compresses streams, so no text is searchable in the PDF bytes.
- **A3 English time expressions parse.** "yesterday evening" / "yesterday 7 pm" now parse (day words, am/pm, o'clock, part-of-day canonical hours with the display keeping the part word — "kal, shaam", no false precision). Gap answer + confirm-gate correction share the extractor, so no correct→still-wrong loop.
- **A4 OTP sharing is asked.** The gaps flow now asks an OTP/PIN Yes/No question (the OTP itself is never typed) when the transcript never mentions it — the Step 18 OTP-shared alert is reachable via the guided flow. Screenshot read: step19-a4-otp-alert (card ₹20,000 / kal 7 baje / UPI / SBI).
- **A5 Triage + A6 Guide detail fully English in EN mode.** Triage route takes `lang`; the 5 Guide h2s keyed. Screenshots read: step19-a5-triage-en, step19-a6-guide-en.
- **A7 Multi-bank picks the first mention in the text** (not array order). **A8 Mic AudioContext resumed** (`ctx.resume()` — live mic still untested, only Rishabh on his own Chrome can verify it). **A10 390px touch targets 44px** (the +3px pill caused a 1px overflow at 1034×633, fixed via stage-fit 212→215px). **A11 ack placeholder is the real 329 format** (`329XXXXXXXXXXX`, 14 digits). **A12 bank-draft fallback via i18n.** **A13 dead `DEMO_LABEL` removed.**
- **A9 Offline reload works on the first visit — real diagnosis, not just the prescribed fix.** skipWaiting + clients.claim alone still served a blank page: (1) first-visit JS/CSS load before the worker takes control, so the app now posts its loaded asset URLs to the worker (`cache-assets` message) for caching; (2) even cached, the worker's `caches.match(event.request)` returned null while a page-side match returned 200 — root cause: the server sends `Vary: Origin`, `cache.add()` stores no-Origin requests, the page's CORS module-script requests carry Origin. Fix: `caches.match(..., { ignoreVary: true })`. Residual: lazy chunks + Manrope woff2 fail offline only if the reload happens before idle prefetch — cosmetic, panic path renders.
- **A14 Docker hardening:** `restart: unless-stopped` + HEALTHCHECK; `.dockerignore` adds `ml/data/raw` (152 MB) + `tests/shots-local` (31 MB). `docker compose up` still NOT run here (no Docker on the VM). **A15 PNG icons generated** (`public/icon-192.png`, `public/icon-512.png`, from the favicon SVG, pixel-verified) and referenced in the manifest — **binary, NOT in this push; upload via web UI afterwards.** SW cache `rakshio-v2` → `rakshio-v3`.
- Evidence: build green, vitest **78/78** (15 files, +17 Step 19), Playwright full suite **86/86 passed (6.8m), 0 failed**, axe 0 on triage, guide and coach in English. Secret scan clean, no `.env` file. NOT deployed — live still serves v10; deploy needs his word.

## Step 20 — Hunt 2, all 8 fixed in one pass (28 Nov)

- **B1 Amount parser: English number words + silent wrong amounts.** ONES gained one..ninety, SCALES gained hundred/thousand; "and" joins runs, "a/an" counts as 1 only before a scale, "half" adds 0.5 ("half a lakh" → ₹50,000, "one and a half lakh" → ₹150,000). Decimal+scale pre-pass ("1.5 lakh" → ₹150,000), "20k" shorthand, digit regex now needs ≥3 digits ending in a digit ("2 lakh 50 thousand" → ₹250,000, not ₹50). All 17 Hunt 2 FAIL probes pass; 52 OK cases stay OK; Playwright end-to-end for "twenty thousand" free text AND gap answer.
- **B2 Vault chain broke on a second incident's evidence.** `addEvidence` now takes prevHash from the incident's own last row, inside one Dexie transaction — interleaved A+B adds keep both chains green.
- **B3 Double-clicking Save forked the chain.** Transaction (with `Dexie.waitFor` for the SHA-256 — a plain await auto-commits the transaction) + a synchronous ref guard and disabled state on the Save button. 10 concurrent adds → 10 rows, chain valid; dblclick → 1 row.
- **B4 Vault/Proof showed "0 / No evidence yet" for the wrong incident.** Both screens show which incident the evidence belongs to (`#RK-…`) and name the incident holding it when the active one is empty.
- **B5 OTP denial read as sharing.** Negation window around the credential word (not/never/didn't/nahi/nahin/mat/no; "nahi to" excluded). "I did not share any OTP" / "OTP nahi diya" → false.
- **B6 Vault/Proof flashed "0 / No evidence yet" before rows loaded.** Loading state distinct from the empty state, pinned with a MutationObserver that counts appearances.
- **B7 Triage h1 said "Home".** `EXTRA_TITLES` gains `/triage`. The shared empty-state h3s ("Kya yaad rakhein", Bank preview) became h2s — they followed the shell h1 directly on all 7 gated pages.
- **B8 Header language `<select>` was 20px tall at 390px.** Now 44px.
- Evidence: build green, vitest **133/133** (17 files), Playwright full suite **95/95 passed (7.1m), 0 failed**, axe 0 on triage and vault. Secret scan clean, no `.env` file. NOT deployed — live still serves v11; deploy needs his word. A15 PNG icons still NOT in the repo (binary, web-UI upload pending).

## Step 21 — Phase 3 scope expansion + gap-analysis fold-in (28 Nov)

- **Deadlines corrected (the biggest fix).** The "1930 ≤ 48 hours" claim had no source — web-verified, dropped. 1930 is now "best in the first 4 hours"; the portal clock starts at the 1930 call (24h from it), never at fraud time; the bank deadline is 3 working days, 5 calendar days from 1 Jan 2027. No-call → Pending chip + unknown-time ring, never a fake fresh countdown.
- **New features.** Four fraud-type parsers (courier / task / crypto / loan-app scams); Chakshu draft card on the Portal page (copy-only); Do-Not-Pay card (`/donotpay`, huge type, `tel:1930`, caller-number copy); Judge Mode sandbox (20-minute-old demo, DEMO badges, fictional-data banner, 4-step tour, one-tap restore of the real incident, "Try the demo" on Home); follow-ups extended to 30d/90d; large-type mode (Settings); Shield model warms on idle; Home Shield tile shows model/rule disagreement.
- **Trust fixes.** Credential masking (16-digit → last 4, 12-digit → last 4 unless next to a UTR word); ack format warning (14 digits, 229/329); 1860 numbers marked chargeable; "Looks fine" → "No red flags found"; Proof PDF marks confirmed vs as-reported; wipe deletes caches + unregisters the SW; storage-failure banner; Care Circle no-contact branch; Vault 5 MB cap + image downscale; mic follows the UI language and degrades to text with a reason where unsupported; TTS picks a real voice per language.
- **Deck + master plan.** Deck 48h claim removed (PDF regenerated). Master-plan figure updated to the verified ₹11,158 crore / 32.80 lakh (MHA Lok Sabha reply, 21 July 2026) with "saved is not returned".
- **Cut / untestable.** P8 multi-debit, P10 app PIN, wider Indian languages, Shield recovery-offer examples, T6 SW-update test, S1 `docker compose up` (no Docker here), S2 PWA icons (binary, web-UI upload), S3/S4 (see ledger). The 1 Playwright failure from the build agent's run (`step17 bug 2b`) is fixed in the Step 21 integration fix (see ledger): the Shield line + `modelWarning()` now use the shipped 0.65 threshold instead of a hardcoded 0.5 cut, so the 52% retrain score reads "safe" with the disagree warning. DEMO.md 0:50–1:20 deadlines corrected in the same fix (1930 turant / pehle 4 ghante, portal 24h from the call, bank 3 working days).
- Evidence: build green, vitest **167/167** (20 files), Playwright full suite **107 passed, 1 failed (8.9m)** — the 1 failure is step17 bug 2b (model); step21 spec **13/13**; axe 0 on donotpay (390px), judge, coach, portal; screenshots read (`tests/shots-local/step21-*.png`). Secret scan clean, no `.env` file. NOT deployed — live still serves v11; deploy needs his word. **Step 21 integration fix (same day): build green (9.04s), vitest 167/167, Playwright full suite 108/108 (8.3m, exit 0), axe 0 on Shield EN + HG — 2b resolved, DEMO.md deadlines corrected (see ledger).**

## Step 22 — mic fix, one pass (28 Nov, incl. E2E #8 M1–M2)

- **Root cause (the mic never worked live from day one).** Rishabh tested the live mic and got the generic "Mic se sunne me dikkat aayi" — that string is the catch-all `other` error bucket. `processLocally = true` was the break: Chrome 139+ honours it, and with no downloaded on-device Hindi language pack `start()` fails with `language-not-supported` — unmapped, so it landed in `other`. The flag is removed (standard server path; Settings already discloses that browser speech recognition sometimes uses an external service). The `onend` restart loop also restarted right after error ends (`aborted` in a loop while the UI already showed failure) — now restarts only on a clean end, never after an error end; silence still restarts. The real error was never logged or shown — now `console.warn` + distinct `aborted` / `language-not-supported` kinds with their own guidance + a diagnostic line ("Check code: language-not-supported") under the error UI.
- **M1 (E2E #8): Done trapped the user on a dead mic screen.** Done with nothing heard only showed a note and stayed put (timer frozen at 00:21). Now Done always leaves the Listen screen — nothing heard → back to the report start screen; interim-only text is submitted instead of stranding the user.
- **M2 (E2E #8): "Press Retry" with no Retry button.** The `other` error state had no button. All error states that promise Retry now have a real one (re-attempts the session) + a "write instead" button.
- **Mic self-test in Settings.** 10-second check with a live level bar — shows the heard transcript or names the exact failure + raw code, so the mic can be proven without a full report flow.
- Evidence: build green (9.12s), vitest **180/180** (21 files: +13 Step 22), Playwright full suite **121/121 passed (9.0m), 0 failed, exit 0**, step22 spec **10/10**, axe 0 on Listen EN + Settings EN; screenshots read (`tests/shots-local/step22-listen-lang-hg.png`, `step22-listen-lang-en.png`, `step22-mictest-heard.png`, `step22-mictest-fail.png`). Secret scan clean, no `.env` file. **NOT pushed, NOT deployed — live still serves v12; push + deploy need his word.** The live mic still needs Rishabh's own Chrome re-test after push + deploy — the fix removes the known break, but only his device can prove recognition actually starts there.

- Step 23 (29 Nov): E2E #8 bugs B1–B8 fixed in one pass — card/Aadhaar amount fix, bare deep links, Shield dark text, demo clock, DEMO badge, Coach ₹₹, ack 229/329, dock clearance. Detail in BUILD_LEDGER.md.

## Deliberately NOT done

- Demo video (script ready in `docs/DEMO.md`, record 29 Nov).
- Dashboard submission (30 Nov 11:59 pm) — needs Rishabh's word.

## Architecture

```
src/
  voice/          VoiceAdapter (SpeechRecognition/Synthesis), prompts
  engines/
    understanding/  extract.ts — deterministic parser (Appendix A rules)
    orchestrator/   machine.ts (screen state machine),
                    deadlines.config.ts (deadlines as data + sources),
                    clock.ts (deadline states, action ordering)
  screens/        Panic, Listen, Gaps, Confirm, Incident, Actions, Coach
  dashboard/      GlassShell (Glassy design), Home, GuidePage, ToolPages,
                  SettingsPage, ReportFlow — HashRouter, 12 tool routes + /guide + /judge
  engines/guide/  guide.ts — deterministic situation guides (32 situations)
  theme/          rakshioTheme.ts — Astryx defineTheme on the Calm palette
  components/     Toast (confirmation toasts), ErrorBoundary (calm fallback)
  state/          store.ts — localStorage only
  demo/           seed.ts — ₹20,000 UPI demo scenario
```

Design: Calm Mode tokens (18px min text, 48px touch targets, high
contrast, one action per screen). Motion is calm only — 220ms crossfades,
press feedback, no loops, reduced-motion respected. Primitives from
Astryx (Button, Badge, Card); the giant mic button is hand-built because
no library ships a 160px calm panic button.

## Docs

- `docs/PRIVACY.md`, `docs/THREAT_MODEL.md`, `docs/DEMO.md`
- `docs/decisions/` — ADRs for the significant calls (local-only storage,
  deterministic engine, no backend, Astryx primitives).
- `docs/RAKSHIO-pitch-deck.pdf` — 8-slide pitch deck (source
  `docs/RAKSHIO-pitch-deck.html`, export with `node scripts/export-deck.mjs`).
