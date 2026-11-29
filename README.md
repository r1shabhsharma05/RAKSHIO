# RAKSHIO — Fraud Golden Hour Response System

**A voice-first cyber fraud recovery companion for India.**

After a UPI fraud, an unauthorised debit, a fake customer-care call or an
OTP scam, the victim speaks what happened — in Hindi, English or Hinglish.
RAKSHIO extracts the facts, confirms them back, and walks the victim through
the first hour: stop the loss, call 1930, notify the bank, complete the
portal complaint, and keep tamper-evident proof of everything.

> **Try it live:** [bright-boba-9edf34.netlify.app](https://bright-boba-9edf34.netlify.app)
>
> Built for Scaler × Wispr Flow **"India Runs on Voice"** — Round 2,
> Track 5 (Everyday Access). Solo entry.

## The problem

Cyber fraud in India is measured in crores, not cases. In a Lok Sabha reply
on 21 July 2026, the Ministry of Home Affairs reported **₹11,158 crore
lost to cyber fraud and 32.80 lakh complaints** — and the number keeps
climbing. The money moves in minutes; the victim's response takes hours.

The gap is not information. The 1930 helpline, the National Cybercrime
Reporting Portal and every bank's fraud desk already exist. The gap is the
first hour after the fraud:

- **Panic.** The victim is shaken and does not know what to do first.
- **Lost details.** The amount, the reference number, the exact time and the
  bank are scattered across SMS, call logs and memory — and they fade.
- **No script.** Calling 1930 or a bank without knowing what to say wastes
  the call, and a second scam — a fake "recovery agent" — often follows the
  first.
- **No proof.** Screenshots get deleted, messages get lost, and there is no
  organised record to hand to the bank or the police.

RAKSHIO exists for that hour. It does not file the complaint for the victim
— no app can — it makes sure the victim reaches the right place, with the
right facts, in time.

## How it works

### 1. Speak, don't type

On the panic screen the victim taps the microphone and speaks — or writes —
what happened, in Hindi, English or Hinglish. The on-device Understanding
Engine extracts the amount, bank, payment method, time and fraud type, and
reads the facts back for confirmation. Nothing is guessed: a field the
engine cannot extract is asked as a question, never filled in silently.
Card numbers, OTPs, PINs and Aadhaar numbers are masked before anything is
stored.

### 2. The Golden Hour Clock

Three deadlines, each with its source, run live from the incident:

| Action | Deadline | Why |
| --- | --- | --- |
| Call **1930** | As soon as possible — best in the first **4 hours** | The helpline can freeze the trail while the money is still moving |
| File on **cybercrime.gov.in** | Within **24 hours of the 1930 call** | The portal complaint carries the acknowledgement number the bank asks for |
| Inform the bank | Within **3 working days** | The bank's liability window is measured from when it is told |

The clock is honest about what it does not know: if the fraud time is
unknown, the ring says so instead of showing a fresh countdown.

### 3. Guided action, step by step

- **1930 Call Coach** — the exact script to read on the call, in the
  victim's language, with a checklist of what to note down.
- **Portal Copy Deck** — every field of the cybercrime.gov.in complaint,
  pre-written from the incident, ready to copy. RAKSHIO never submits
  anything on the victim's behalf.
- **Bank Alert Kit** — verified helplines for 10 banks, with a ready-made
  draft message and the steps to block the card or UPI.
- **Follow-up Guardian** — reminders at 1 hour, 24 hours, 3 days and 7 days,
  with a downloadable calendar file.

### 4. Evidence that holds up

Every piece of evidence — a screenshot, a message, a call note — is stored
on the device with a **SHA-256 hash chain**: each entry carries the hash of
the one before it, so any change breaks the chain. A built-in tamper test
proves the chain on a copy, never touching the real records. The Proof Pack
exports a PDF and a ZIP of the incident, the evidence and the root hash.
The PDF renders Devanagari, so a statement written in Hindi reaches the
bank or the police in Hindi.

### 5. Protection against the second scam

**Second-Scam Shield** checks any recovery offer, refund message or
suspicious SMS against 16 transparent, weighted rules — and shows exactly
which rules fired and why. An on-device machine-learning model, trained on
42,612 real labelled SMS and email messages, adds a second opinion. The
rules always lead: if the model and the rules disagree, the screen says so
plainly and tells the victim to trust the rules.

### 6. Family, with consent

**Care Circle** shares a short summary with a trusted family member — only
with the victim's explicit permission, only to a number the victim picks.
An offline QR SOS card works even without network.

## Architecture

Everything runs on the victim's device. There is no backend, no database
server, no account and no API key. The app is a static React + TypeScript
progressive web app; it installs from the browser and works offline.

```mermaid
flowchart TB
    subgraph Device["Victim's device — nothing leaves it"]
        UI["React UI\n12 tools + Judge Mode"]
        ENG["Understanding Engine\namount · bank · method · time"]
        VAULT["Evidence Vault\nIndexedDB + SHA-256 chain"]
        SHIELD["Second-Scam Shield\n16 rules + on-device TF.js model"]
        PROOF["Proof Pack\nPDF + ZIP, Devanagari"]
        SW["Service worker\nper-build cache, offline first"]
    end
    UI --> ENG
    UI --> VAULT
    UI --> SHIELD
    UI --> PROOF
    SW --> UI
    UI -- "tel:1930 · cybercrime.gov.in · bank helplines" --> EXT["Outside the app\nhelpline · portal · bank"]
```

### User flow

```mermaid
flowchart LR
    A["Panic screen\nspeak or write"] --> B["Confirm the facts\n4-question gate"]
    B --> C["Incident card\n+ Golden Hour Clock"]
    C --> D["1930 Call Coach\nread the script"]
    C --> E["Portal Copy Deck\ncopy the fields"]
    C --> F["Bank Alert Kit\nblock + draft"]
    C --> G["Evidence Vault\nsave + hash-chain"]
    G --> H["Proof Pack\nPDF + ZIP"]
    D --> I["Follow-up Guardian\n1h · 24h · 3d · 7d"]
```

### Evidence hash chain

```mermaid
flowchart LR
    R1["Entry 1\nhash = SHA-256(data 1)"] --> R2["Entry 2\nhash = SHA-256(data 2 + hash 1)"]
    R2 --> R3["Entry 3\nhash = SHA-256(data 3 + hash 2)"]
    R3 --> ROOT["Root hash\nin the Proof Pack"]
    style ROOT fill:#0369a1,color:#fff
```

Changing any entry changes its hash, which changes every hash after it —
so tampering is detected by re-verifying the chain, not by trusting a
label. The chain is per incident, and saving twice (even a double tap)
writes exactly one entry.

## Screenshots

| Panic screen | Incident card | Action plan |
| --- | --- | --- |
| ![Panic screen — giant mic, one-tap 1930 call](tests/shots/panic.png) | ![Incident card — confirmed facts, timeline](tests/shots/incident.png) | ![Actions — Golden Hour Clock, action queue](tests/shots/actions.png) |

## Setup

### Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npx playwright test
```

### Run with Docker

```bash
docker compose up
# App opens on http://localhost:3000
```

No `.env` file is needed — the app starts with no secret keys. Features
that would need one simply say "key not set" instead of failing.

## Privacy

- **On-device only.** Incidents, evidence and settings live in the
  browser's IndexedDB and localStorage. Nothing is uploaded, synced or
  sent to any server.
- **No account, no tracking.** No sign-in, no analytics, no third-party
  requests except the fonts and background image the app ships with.
- **Sensitive numbers are masked.** OTPs, PINs, CVVs, full card numbers and
  Aadhaar numbers are never stored in full — only the last four digits,
  and only where the number is needed at all.
- **Wipe deletes everything.** Settings → Wipe removes incidents,
  evidence, caches and the service worker.
- **Honest limits.** RAKSHIO never claims a call was made, a complaint was
  filed, or money was recovered. The Call Coach logs only that the victim
  pressed "Done". The Proof Pack marks every fact as confirmed by the
  victim or as reported, never as verified by RAKSHIO.

See [docs/PRIVACY.md](docs/PRIVACY.md) and
[docs/THREAT_MODEL.md](docs/THREAT_MODEL.md).

## The model — what it is and what it is not

The Second-Scam Shield carries a TensorFlow.js model trained on **42,612
real labelled messages** (SMS spam, Enron spam, phishing email — full
pools, not samples). Held-out test results (n = 4,264):

| Metric | Value |
| --- | --- |
| Accuracy | **97.0%** |
| Precision | 95.94% |
| Recall | 96.29% |

What this means, honestly:

- The model is **English SMS and email**. It is weaker on Hinglish — a
  48-row Hinglish probe scored 66.7%. The danger example in the Shield
  scores about 52% from the model while the rules say DANGER, and the
  screen shows that disagreement.
- The model is an **extra signal, never the verdict**. The 16 transparent
  rules decide; the model never overrides a rule flag and never hides its
  score.
- **99% was not reached**, and is not claimed. Reaching it would need real
  labelled modern Indian fraud messages, which do not exist publicly.
  Retraining is reproducible: see [ml/README.md](ml/README.md).

## Languages

Hindi, English and Hinglish across the whole app — interface, voice
recognition, call script and PDF. The 32 Situation Guides (courier scam,
digital arrest, task scam, sextortion and 28 more) are written in Hinglish,
the language victims actually speak.

## Known limitations

- Voice recognition depends on the browser's speech service — it works in
  Chrome on Android and desktop; Firefox, iOS PWAs and in-app browsers
  fall back to typing, and the app says so instead of failing silently.
- The model is English-only (see above); Hinglish fraud messages are
  judged by the rules.
- `docker compose up` and the Nginx config have not been run on the
  development machine (no Docker there); the one-command start is
  documented, not yet proven end to end.
- No licence has been chosen for this repository yet.

## Documentation

- [docs/PRIVACY.md](docs/PRIVACY.md) — what is stored, what is never stored
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) — what the app protects
  against, and what it does not
- [docs/DEMO.md](docs/DEMO.md) — the 3-minute demo script
- [ml/README.md](ml/README.md) — datasets, licences, metrics, retraining
- [BUILD_LEDGER.md](BUILD_LEDGER.md) — per-step build record
- [docs/RAKSHIO-pitch-deck.pdf](docs/RAKSHIO-pitch-deck.pdf) — pitch deck
