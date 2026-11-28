# RAKSHIO — Full Bug Hunt 2, 2026-11-28

Hunt only. No source file changed. Live site at hunt time: v11, HEAD `3790078d`.
Local suite at hunt end: **vitest 78/78 (exit 0), Playwright 86/86 (exit 0)**.

The first hunt found 15, Step 19 fixed them, E2E #7 found 3 new ones. This hunt
went deeper: every engine field × every locale × all three entry paths
(free text / gap answer / confirm-gate correction — all funnel through the same
`mergeField`, so a parse gap is a gap everywhere), Vault stress in the real
browser, PDF text actually extracted, true 1034/390 viewports, offline
first-visit, i18n grep, deadlines re-checked.

- **Group A — confirmed bugs to fix: 8** (3 High, 3 Medium, 2 Low)
- **Group B — untestable here: 5**
- **Group C — non-bugs / by design: 9**

---

## Group A — Confirmed bugs to fix

### High

**B1 — Amount parser: English number words missing AND silent wrong amounts**
(E2E #7 bug 1, root-caused + widened by matrix probe)
- Files: `src/engines/understanding/extract.ts` — `ONES`/`SCALES` hold Hindi
  words only (`bees`, `hazaar`, `lakh`…); no English number words at all.
  `parseNumberWords`/`parseAmount` are the only amount path, and
  `ReportFlow.mergeField` re-runs the same extractor for gap answers and
  confirm-gate corrections, so the gap is identical on all three entry paths.
- Repro (vitest probe, `NOW = 2026-11-28T12:00+05:30`):
  - Null (silently lost): "twenty thousand" / "two thousand" / "fifty
    thousand" / "ten thousand" / "five hundred" / "one thousand five hundred"
    / "twenty thousand five hundred" — free text AND gap answer
    ("twenty thousand rupaye"). The E2E #7 sentence "Yesterday evening,
    twenty thousand rupees were debited from my SBI account via UPI" → null.
  - Wrong (silently mis-stated, worse than null): "one lakh twenty thousand"
    → **₹100,000** (drops the 20,000); "2 lakh 50 thousand" → **₹50**
    (the digit regex `/\b(\d[\d ]{2,})\b/` matches "50 " — trailing space
    counts as the 3rd char — and the digit-first branch returns 50 before
    any word scan); "1.5 lakh" → **₹600,000**, "2.5 lakh" → **₹700,000**
    (tokens split "1.5" into "1"+"5", summed as 6/7, then scaled);
    "half a lakh" → **₹100,000**, "one and a half lakh" → **₹100,000**
    (scale-only fallback on bare "lakh").
  - Also null: "20k"/"20K" shorthand; "twenty thousand and five hundred"
    ("and" breaks the run, and "five hundred" alone is unparseable anyway).
  - Working: digits ("20000", "20,000", "20,000/-"), Hindi words
    ("bees hazaar", "do lakh pachaas hazaar" → 250000 ✓), Devanagari
    ("बीस हज़ार रुपये" → 20000 ✓), "dedh lakh" → 150000 ✓, "one lakh" →
    100000 ✓ (scale-only path).
- Impact: an English-speaking victim gets an incident with Amount: Unknown
  (or a wrong amount the confirm gate then shows as fact). The gap question's
  own placeholder invites "twenty thousand, or 20000" — the invited answer
  is the one that fails.

**B2 — Vault hash chain breaks the moment a second incident gets evidence**
(Found by stress probe; confirmed in the real browser)
- Files: `src/engines/evidence/vault.ts:31-33` — `addEvidence` takes
  `prevHash` from the GLOBAL last row (`db.evidence.orderBy('id').last()`),
  but `verifyChain`/`listEvidence` are per-incident and expect each
  incident's first row to have `prevHash === ''`.
- Repro (vitest): interleave 4 adds to incident A + 4 to incident B →
  verifyChain(A) **false**, verifyChain(B) **false**. Repro (Playwright,
  real browser): add "Entry A1" to incident A, switch active to B, add
  "Entry B1" → B's row has `prevHash = <A1.hash>`; Verify on B:
  "✗ Chain TOOTI — record #2 badla gaya hai. (1 entries)". And any later
  add to A takes B's hash as its prevHash, breaking A too.
- Impact: Verify turns red on a legitimate vault as soon as the user has
  two incidents with evidence. The tamper-evident guarantee — the app's
  core differentiator — reports tampering where none happened.

**B3 — Double-clicking "Save to Vault" breaks the chain (concurrent-add race)**
- Files: `src/engines/evidence/vault.ts:31-38` (`addEvidence` reads last,
  then adds — no transaction/lock); `src/screens/Vault.tsx` — the Save
  button has no busy/disabled state during the async add.
- Repro (vitest): `Promise.all` of 10 adds → 10 rows stored, verifyChain
  **false** (brokenAt=2 — several rows share the same prevHash).
  Repro (Playwright, real browser): `dblclick` on Save → 2 rows,
  verify: "✗ Chain TOOTI — record #2 badla gaya hai. (2 entries)".
- Impact: a fast double-tap (easy on a phone, in a panic) silently breaks
  the chain. Rows are kept, verification fails.

### Medium

**B4 — Vault/Proof show "0 / No evidence yet" for the wrong incident — evidence looks lost**
(E2E #7 bug 2, mechanism identified; the entry was never deleted)
- Files: `src/dashboard/ToolPages.tsx` — every tool page passes
  `stored={active}`; `src/screens/Vault.tsx` / `src/screens/Proof.tsx` —
  neither shows WHICH incident the evidence belongs to.
- Repro (Playwright, real browser): seed incident A, add "Fraud SMS test"
  to its Vault (count 1, chain verifies). Append incident B, open B's
  detail, tap "Make this incident active", open Vault → heading reads
  "Saved evidence (0)" while Dexie still holds the 1 row for A
  (`incidentId: rk-mx07l4wa`). The E2E #7 "loss" (saved + verified 14:48,
  0 entries by 14:50, later entry made the count 1) matches this exactly:
  the active incident changed between the two Vault views, and the later
  entry belonged to the then-active incident.
- What was ruled OUT: no delete/clear path fires in normal use
  (`db.evidence.delete/clear` exist only in `wipeAll` and tests;
  `tamperTestCopy` clones in memory, verified; reload/navigation loops ×3
  keep 3/3 rows, root hash stable; same-`capturedAt` ties verify clean).
- Impact: data is safe, but the UI presents it as gone, with no incident
  label anywhere to explain it. In a panic app, a victim believing their
  evidence vanished is a serious trust failure. Fix direction: show the
  incident (number/amount) on Vault + Proof, and/or list evidence across
  incidents with an incident tag.

**B5 — OTP denial is read as OTP sharing (no negation handling)**
- Files: `src/engines/understanding/extract.ts:272` — `credentialShared`
  requires `(otp|pin|cvv|password)` + a verb, with no negation check.
- Repro (vitest): "I did not share any OTP" → **true**; "OTP nahi diya" →
  **true**; "maine OTP nahi bataya" → true (same pattern). And because
  `computeGaps` only asks the OTP question when sharing was NOT detected,
  a false positive means the OTP gap question is never asked, the confirm
  gate has no OTP field, and the wrong "shared" flag stands — the incident
  detail shows the OTP-shared alert and the Copy Deck says "OTP/PIN
  shared?: Yes" for a user who explicitly said the opposite.
- Working: "Maine apna OTP share kar diya" → true; "Usne mera OTP le
  liya" → true (Step 19 A4 verb fix held); "I shared my OTP with him" →
  true.

**B6 — Vault/Proof render "0 / No evidence yet" before the stored rows load**
(E2E #7 bug 2, related low — the flash that looks like data loss)
- Files: `src/screens/Vault.tsx:19` (`useState<EvidenceRecord[]>([])`,
  no loading flag), `src/screens/Proof.tsx:19-20` (same pattern).
- The empty note renders on mount; the async `listEvidence` resolves
  after. On a slow device the user sees "No evidence yet" for their saved
  evidence. Fix direction: a loading state distinct from the empty state.

### Low

**B7 — Triage h1 says "Home" (E2E #7 bug 3, root-caused)**
- Files: `src/dashboard/GlassShell.tsx:88,268-270` — `current =
  NAV.find(exact) ?? (startsWith('/incidents/') ? NAV[2] : null) ??
  (EXTRA_TITLES[path] ? … : NAV[0])`. `EXTRA_TITLES` lists only
  `'/judge'`. `/triage` is in neither NAV nor EXTRA_TITLES → falls back
  to NAV[0] = Home.
- Repro (Playwright): `#/triage` h1 = "Home"; `#/judge` h1 = "Judge Mode"
  (correct); `#/incidents/:id` h1 = "Incident Dashboard" (correct, via the
  startsWith carve-out). Fix is one map entry: `'/triage': 'triageTitle'`.

**B8 — Header language `<select>` is 20px tall at 390px (touch target)**
- The A10 fix raised buttons to ≥44px but missed the header select,
  which is present on every page. Playwright 390×844, in-viewport
  measurement: only ONE sub-44px interactive element —
  `SELECT "EnglishहिंदीHinglish" h=20 y=31`. (The first hunt's other two
  candidates — "Judge Mode:17", footer link 39px — were below the fold in
  that probe; in-viewport they are not targets. All 15 routes at 390px:
  `hOverflow=0`.)
- Note: `gd-dock` icon buttons at 390 were measured ≥44px in-viewport.

---

## Group B — Untestable here

**B-U1 — Real mic.** Permission grant, level-meter movement, 15s no-speech
path, Hindi speech → extraction. Never verified live (E2E #2 bug 11, still
open). Step 19 A8 (`await ctx.resume()`) is code-only. **Who:** Rishabh, on
his own Chrome: Report Fraud → speak "Mere SBI account se kal shaam 7 baje
bees hazaar rupaye kat gaye" → level bar should move, amount ₹20,000.

**B-U2 — Real 1930 / bank calls, real complaint filing, real messages,
wipe/reset.** Forbidden in tests; never done.

**B-U3 — `docker compose up` + `nginx -t`.** No Docker/nginx on this VM;
do not install. Files reviewed (A14 verified: restart + healthcheck
present, `.dockerignore` covers `ml/data/raw` + `tests/shots-local`).

**B-U4 — Crash screen + chunk-load fallback rendering in EN.** No failure
ever occurred. Code reviewed (ErrorBoundary reads language from storage,
keyed copy; chunkRecovery exists). To test: block a chunk URL in devtools
and load the app.

**B-U5 — Live cold-load time.** VM cannot reach the live site reliably;
local cold loads were fast (Step 16 mitigations).

---

## Group C — Non-bugs (looked wrong, are by design or already disproven)

- **C1 — A15 icons "missing".** The manifest on main references
  `/icon-192.png` + `/icon-512.png`, but the PNG files are 404 on main
  (never uploaded via web UI after the Step 19 text push). The LIVE v11
  deploy HAS them (dist zip carried them; curl 200 on 28 Nov). Repo-only
  inconsistency, not an app bug — still needs the web-UI upload (already
  flagged in the Step 19 report). Locally the files exist
  (`public/icon-192.png` 1,552 B, `icon-512.png` 35,165 B) and the manifest
  references them.
- **C2 — E2E #7 "Vault entry silently lost".** Not a deletion. Mechanism
  is B4 above (active-incident switch + no incident label). No delete path
  fires; rows survive reloads/navigation.
- **C3 — "20,000/-" and "Rs 20,000/-" parse fine** (20000 ✓). Digits,
  Hindi words, Devanagari digits/words, "dedh lakh", "one lakh" all parse.
- **C4 — Time parsing: all 22 variants pass** (free text + gap answers):
  yesterday evening/last night/tonight/this morning/yesterday 7 pm/7 pm
  yesterday/yesterday 7 o'clock/yesterday afternoon/day before
  yesterday/aaj subah/kal shaam/kal shaam 7 baje/parson dopahar. Step 19
  A3 held.
- **C5 — Bank first-mention, UTR, method (UPI/card/netbanking) all pass.**
  "State Bank" → SBI ✓. QR-scan phrasing yields method null → the gap
  question asks; by design (method enum has no QR value).
- **C6 — Proof PDF honesty verified from extracted text (pdftotext):**
  Done-only → "1930 call tap hua: Nahi"; real tap → "Haan". All values
  real data (amount, UTR, ack 32912345678901, root hash). Step 19 A2 held
  in the document itself, not just on screen.
- **C7 — Offline first-visit FIXED (A9 verified in-browser):** fresh
  context, first paint, go offline, reload → app renders ("Offline Ready
  (PWA)", panic path visible). Second offline reload also renders. The
  Step 19 `Vary: Origin` fix (`ignoreVary: true` + cache-assets message)
  works.
- **C8 — i18n sweep: zero UI leaks.** 19 Devanagari hits outside
  `src/i18n.ts`/`guide.ts` — all benign: 2× "हिंदी" language labels (by
  design), parser tables + comments in `extract.ts`, one comment in
  `clock.ts`/`Incident.tsx`. No hardcoded UI string in EN mode.
- **C9 — Deadlines still current:** RBI notification 200
  (rbi.org.in/Scripts/NotificationUser.aspx?Id=11040); the two gov PDF
  source links still 000 from this VM (DNS resolves, TCP times out — VM
  egress, same as hunt 1; rules re-verified from RBI + bank sources).
  SBI contact page 200. HDFC contact page 000 from this VM (same egress
  block; numbers were verified on hdfc.bank.in in Step 16 and live in
  E2E #7).

---

## Step 19 re-verification (A1–A15)

- A1 Judge confirm names active incident — verified live E2E #7.
- A2 Coach Done ≠ call tap; PDF honest — verified from extracted PDF text.
- A3 English times — verified, 22/22 variants (this hunt).
- A4 OTP question asked — verified live E2E #7.
- A5 Triage English, A6 Guide headings — verified live E2E #7.
- A7 First-mention bank — verified, 6/6 cases (this hunt).
- A8 Mic `ctx.resume()` — code-only; live mic still B-U1.
- A9 Offline first-visit — verified in-browser (this hunt).
- A10 390px targets — verified except the header select (B8).
- A11 Ack placeholder `329XXXXXXXXXXX` — verified live E2E #7.
- A12 banks.ts i18n fallback, A13 dead export removed, A14 Docker
  hardening — verified by file inspection (this hunt).
- A15 PNG icons — files exist locally + manifest references them; repo
  upload still pending (C1).

## Verification done

- **Vitest 78/78, exit 0** (full suite after probe files deleted).
- **Playwright 86/86, exit 0** (full suite after probe files deleted).
- Engine matrix probe: 52 OK / 17 FAIL cases across 5 blocks (amount
  English words + decimals + shorthand + compounds; OTP negation).
- Vault vitest stress: concurrent-10 → chain false; interleave A+B →
  both false; same-ts → ok; tamper-between → ok; reload-read → ok.
- Vault Playwright: H1 (switch active → "Saved evidence (0)", Dexie
  still holds the row), H4b (B chain TOOTI in-browser), H3 (dblclick →
  2 rows, chain TOOTI), H2 (3/3 rows survive 3 reload loops).
- PDF: `pdftotext` on generated PDFs (Done-only vs tapped).
- Viewports: 1034×633 home `hOverflow=0, pageOverflow=0`; 390×844 all 15
  routes `hOverflow=0`; Triage h1 "Home", detail h1 "Incident Dashboard",
  judge h1 "Judge Mode".
- Offline: fresh context, immediate + second offline reloads render.
- i18n: Python Unicode scan, 0 UI leaks.
- Deadlines: RBI 200, SBI 200, gov PDFs 000 (VM egress).

## Evidence index

- `/tmp/hunt2-engine.log` — engine matrix (52 OK / 17 FAIL)
- `/tmp/hunt2-vault.log` — vault vitest stress
- `/tmp/hunt2-vault-pw.log` — H1/H4/H2 Playwright (3 passed)
- `/tmp/hunt2-ui.log`, `/tmp/hunt2-ui2.log` — H4b/H3 Playwright
  (both app behaviours confirmed; 1 probe-expectation typo: "TOOTI"
  vs "BROKEN" — the app text is "TOOTI")
- `/tmp/hunt2-offline.log` — offline + 390px + h1 checks (3 passed)
- `/tmp/hunt2-edge.log` — amount edge cases (9 FAIL of 12)
- `/tmp/hunt2-pdf.log` — PDF generation; extracted text verified via
  pdftotext (files deleted after)
- `/tmp/hunt2-vitest-full.log`, `/tmp/hunt2-pw-full.log` — final full suite

Temp probe files (`src/engines/understanding/hunt2-*.test.ts`,
`src/engines/evidence/hunt2-vault.test.ts`,
`src/engines/proof/hunt2-pdf.test.ts`, `tests/hunt2-*.spec.ts`) were
deleted after the hunt; the suite is back to its shipped counts. Nothing
pushed, nothing deployed.
