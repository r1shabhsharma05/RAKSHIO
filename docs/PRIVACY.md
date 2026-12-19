# RAKSHIO — Privacy

RAKSHIO is local-first by design. There is no backend, no account, no
analytics, and nothing leaves the phone unless the victim deliberately
shares it.

## What is stored — and where

| Data | Where | Notes |
|---|---|---|
| Incidents (amount, time, bank, UTR, fraud type, masked transcript) | `localStorage`, key `rakshio.incidents.v1` (active incident: `rakshio.active.v1`) | Multiple incidents per device. OTP/PIN/CVV digits are masked before storage. |
| Settings, follow-ups, last Shield check | `localStorage`, keys `rakshio.settings.v1`, `rakshio.followups.v1`, `rakshio.shield-last.v1` | Language/theme choices, follow-up state, and the last Shield verdict with its score. |
| Evidence (SMS/notes/files + SHA-256 hash chain) | IndexedDB, database `rakshio-vault` | Text is redacted before storage (OTP/PIN digits, card and Aadhaar numbers). |
| 1930 ack number | `localStorage`, key `rakshio.ack.v1` | Saved only after the victim types it in. |
| Bank reference number | `localStorage`, key `rakshio.bankref.v1.<incidentId>` | Saved only after the victim types it in. |
| Care Circle family number | **Never stored** | Used only to build the WhatsApp link, in memory. |

## What is never collected or stored

- OTP, PIN, CVV, UPI PIN, card numbers, Aadhaar — never asked for, and
  masked if spoken or pasted anyway (4–6 digit numbers next to OTP/PIN
  words; any bare 6-digit run; 16-digit card and 12-digit Aadhaar numbers
  keep only the last 4). The one exception: a 12-digit number spoken next
  to "UTR" / "reference" / "transaction ID" is kept in full, because that
  is the transaction reference the bank and police need — it is stored as
  the UTR field, not as a credential.
- Voice recordings — speech recognition runs in the browser; RAKSHIO keeps
  only the transcript text, masked as above.
- Name, phone number, address, location — the app never asks for them.

## Speech privacy (honest disclosure)

The app shows this in the UI: the browser's speech service may process
voice on its servers. Where the browser offers it, RAKSHIO requests
on-device processing (`processLocally`). Anyone who wants fully offline
input can use Text Mode instead of the mic.

## Sharing

- Care Circle shares only a minimal SOS card, and only with the victim's
  explicit consent (checkbox).
- The Proof Pack (PDF/ZIP) is generated on-device and downloaded by the
  victim; RAKSHIO uploads nothing.
- There is no "send to RAKSHIO" anywhere in the app.

## Deletion

Settings → Wipe deletes everything the app owns on the device: every
`rakshio.*` localStorage key (incidents, settings, follow-ups, ack and
bank-reference numbers, last Shield check), the IndexedDB evidence vault
(`rakshio-vault`, deleted outright), every Cache Storage entry, and the
service-worker registration. There is no server copy to delete — because
there is no server.
