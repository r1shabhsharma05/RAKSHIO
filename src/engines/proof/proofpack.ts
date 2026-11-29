import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import type { StoredIncident } from '../../state/store';
import type { EvidenceRecord } from '../evidence/vault';

// Bilingual Proof Pack: a PDF the victim can hand to the bank or police,
// a ZIP (PDF + evidence list + root hash), and a QR of the root hash.
// Step 24: the PDF now renders Devanagari. pdf-lib cannot shape
// Devanagari on its own (no OpenType layout — vowel signs and conjuncts
// would render broken), so a line containing Devanagari is drawn with
// the browser's own text engine onto a canvas and embedded as an image —
// visually correct, shaped by the same engine that renders the app.
// Latin text stays real, selectable PDF text. The Noto Sans
// Devanagari subset (OFL, ~23 KB) is fetched from /fonts/ and is
// precached by the service worker, so the PDF works offline too; if
// the canvas is unavailable (non-browser runtimes), the line falls
// back to the embedded subset font as real text (unshaped, but the
// PDF still generates instead of crashing).
// Step 21 (H8): the PDF used to print every field the same way — a wrong
// extraction read as a confirmed fact on a bank/police document. Fields
// the victim confirmed in the Confirm step are marked "(aapne confirm
// kiya)"; the rest are marked "(aapke bataye anusaar)" so the reader can
// see what was verified and what is as-reported. Pure helper, unit-tested.
export function confirmedMark(confirmed: boolean | undefined): string {
  return confirmed ? '(aapne confirm kiya)' : '(aapke bataye anusaar)';
}

// Devanagari code points (U+0900–U+097F, U+A8E0–U+A8FF). Tested by code
// point, not a regex character class: the range holds combining marks,
// which trips the no-misleading-character-class lint rule.
const isDevanagari = (ch: string): boolean => {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0x0900 && cp <= 0x097f) || (cp >= 0xa8e0 && cp <= 0xa8ff);
};
const hasDevanagari = (text: string): boolean => [...text].some(isDevanagari);
const stripDevanagari = (text: string): string =>
  [...text].filter((ch) => !isDevanagari(ch)).join('');
const FONT_URL = '/fonts/NotoSansDevanagari-subset.ttf';
const FONT_BOLD_URL = '/fonts/NotoSansDevanagari-Bold-subset.ttf';
const INK = '#0d4a6e';

let fontBytesCache: Promise<ArrayBuffer | null> | null = null;
let fontBoldBytesCache: Promise<ArrayBuffer | null> | null = null;
let canvasFontReady: Promise<boolean> | null = null;

async function fetchFont(url: string, cache: Promise<ArrayBuffer | null> | null): Promise<ArrayBuffer | null> {
  void cache;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

function loadFontBytes(): Promise<ArrayBuffer | null> {
  if (!fontBytesCache) fontBytesCache = fetchFont(FONT_URL, null);
  return fontBytesCache;
}

function loadFontBoldBytes(): Promise<ArrayBuffer | null> {
  if (!fontBoldBytesCache) fontBoldBytesCache = fetchFont(FONT_BOLD_URL, null);
  return fontBoldBytesCache;
}

/** Make the subset usable by <canvas> so the browser shapes Devanagari. */
function ensureCanvasFont(): Promise<boolean> {
  if (!canvasFontReady) {
    canvasFontReady = (async () => {
      try {
        if (typeof document === 'undefined' || !('fonts' in document)) return false;
        const bytes = await loadFontBytes();
        const boldBytes = await loadFontBoldBytes();
        if (bytes) {
          const face = new FontFace('Noto Sans Devanagari', bytes);
          await face.load();
          document.fonts.add(face);
        }
        if (boldBytes) {
          const faceBold = new FontFace('Noto Sans Devanagari', boldBytes, { weight: '700' });
          await faceBold.load();
          document.fonts.add(faceBold);
        }
        return true;
      } catch {
        return false;
      }
    })();
  }
  return canvasFontReady;
}

function canvas2d(): CanvasRenderingContext2D | null {
  try {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    return canvas.getContext('2d');
  } catch {
    return null;
  }
}

export async function buildProofPdf(
  stored: StoredIncident,
  evidence: EvidenceRecord[],
  root: string | null,
  ackNumber: string | null,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  // Embedded subset, only used when a Devanagari line cannot be drawn
  // as a canvas image (non-browser runtimes) — lazy, never embedded
  // unless a Devanagari line actually needs it.
  let devFont: Awaited<ReturnType<typeof doc.embedFont>> | null = null;
  let devBold: Awaited<ReturnType<typeof doc.embedFont>> | null = null;
  const getDevFont = async (b: boolean) => {
    if (b) {
      if (!devBold) {
        const bytes = await loadFontBoldBytes();
        if (bytes) devBold = await doc.embedFont(bytes);
      }
      return devBold;
    }
    if (!devFont) {
      const bytes = await loadFontBytes();
      if (bytes) devFont = await doc.embedFont(bytes);
    }
    return devFont;
  };

  const page = doc.addPage([595, 842]);
  const { height } = page.getSize();
  let y = height - 50;

  // A line with Devanagari is rendered as a canvas image (correct
  // shaping); everything else is real PDF text.
  const line = async (text: string, size = 12, b = false, gap = 18) => {
    if (hasDevanagari(text)) {
      const ctx = canvas2d();
      if (ctx) {
        await ensureCanvasFont();
        const px = size * 2;
        ctx.font = `${b ? '700 ' : ''}${px}px "Noto Sans Devanagari", sans-serif`;
        const w = ctx.measureText(text).width;
        const canvas = ctx.canvas;
        canvas.width = Math.max(1, Math.ceil(w) + 4);
        canvas.height = Math.ceil(px * 1.6);
        const c2 = canvas.getContext('2d');
        if (c2) {
          c2.font = `${b ? '700 ' : ''}${px}px "Noto Sans Devanagari", sans-serif`;
          c2.fillStyle = INK;
          c2.textBaseline = 'alphabetic';
          c2.fillText(text, 2, px * 1.15);
          const png = await doc.embedPng(canvas.toDataURL('image/png'));
          const drawW = canvas.width / 2;
          const drawH = canvas.height / 2;
          page.drawImage(png, { x: 50, y: y - drawH + size * 0.35, width: drawW, height: drawH });
          y -= gap;
          return;
        }
      }
      // No canvas: embedded subset as real text (unshaped, but present).
      const df = await getDevFont(b);
      if (df) {
        page.drawText(text, { x: 50, y, size, font: df, color: rgb(0.05, 0.29, 0.43) });
        y -= gap;
        return;
      }
      // Last resort: Latin-only fallback — strip Devanagari so the
      // standard font never throws on an unencodable glyph.
      const latin = stripDevanagari(text);
      page.drawText(latin, { x: 50, y, size, font: b ? bold : font, color: rgb(0.05, 0.29, 0.43) });
      y -= gap;
      return;
    }
    page.drawText(text, { x: 50, y, size, font: b ? bold : font, color: rgb(0.05, 0.29, 0.43) });
    y -= gap;
  };
  const wrap = async (text: string, size = 11) => {
    const words = text.split(' ');
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).length > 78) { await line(cur.trim(), size); cur = w; }
      else cur += ' ' + w;
    }
    if (cur.trim()) await line(cur.trim(), size);
  };

  await line('RAKSHIO — Fraud Incident Proof Pack', 16, true, 24);
  await line('Ye RAKSHIO dwara banaya gaya record hai. Ye koi police/bank report nahi hai.', 10, false, 26);
  await line('Incident Summary (Vivaran)', 13, true);
  await line(`Rashi (Amount): ${stored.amount != null ? `Rs ${stored.amount.toLocaleString('en-IN')}` : 'Pata nahi'} ${confirmedMark(stored.confirmed?.amount)}`);
  await line(`Samay (Date/Time): ${stored.fraudAtDisplay ?? 'Pata nahi'} ${confirmedMark(stored.confirmed?.fraudAt)}`);
  await line(`Bank / App: ${stored.bank ?? 'Pata nahi'} ${confirmedMark(stored.confirmed?.bank)}`);
  await line(`Tareeka (Method): ${stored.method ?? 'Pata nahi'} ${confirmedMark(stored.confirmed?.method)}`);
  await line(`UTR / Reference: ${stored.utr ?? 'Nahi mila'}`);
  await line(`Fraud type: ${stored.fraudType ?? 'Pata nahi'}`);
  await line(`OTP/PIN share hua: ${stored.credentialShared ? 'Haan' : 'Nahi'}`);
  await line(`1930 Ack number: ${ackNumber ?? 'Abhi nahi mila'}`);
  await line(`1930 call tap hua: ${stored.callTappedAt ? 'Haan' : 'Nahi'}`);
  y -= 8;
  // Step 24: the victim's own words, as they told RAKSHIO (masked
  // transcript) — the part a bank or police officer actually reads
  // first, and the part that carries Devanagari when the victim spoke
  // Hindi. Rendered through the same line path, so Devanagari shapes
  // correctly instead of breaking.
  if (stored.transcript?.trim()) {
    await line('Aapne kya bataya (What you told RAKSHIO)', 13, true);
    await wrap(stored.transcript.trim(), 11);
    y -= 8;
  }
  await line('Evidence (Saboot) — hash-chained, tamper-evident', 13, true);
  if (evidence.length === 0) {
    await line('Koi evidence abhi save nahi hua.', 11);
  } else {
    for (const e of evidence) {
      await line(`- [${e.kind}] ${e.label} — ${new Date(e.capturedAt).toLocaleString('en-IN')}`, 10, false, 14);
      await line(`  hash: ${e.hash.slice(0, 24)}…`, 9, false, 14);
    }
  }
  y -= 8;
  await line('Root hash (Evidence chain ka aakhri hash)', 13, true);
  await wrap(root ?? 'Koi evidence nahi — root hash nahi bana.', 10);
  y -= 8;
  await line('Disclaimer', 13, true);
  await wrap('RAKSHIO ne koi report file nahi ki hai. Ye pack sirf aapke record ke liye hai. 1930 aur cybercrime.gov.in par complaint aapko khud karni hoti hai. RAKSHIO recovery ka vaada nahi karta.', 10);
  await line(`Banaya gaya: ${new Date().toLocaleString('en-IN')}`, 10, false, 14);

  return doc.save();
}

export async function buildProofZip(pdfBytes: Uint8Array, evidence: EvidenceRecord[], root: string | null): Promise<Blob> {
  const zip = new JSZip();
  zip.file('RAKSHIO-proof.pdf', pdfBytes);
  zip.file('evidence.json', JSON.stringify(evidence, null, 2));
  zip.file('root-hash.txt', root ?? 'no-evidence\n');
  return zip.generateAsync({ type: 'blob' });
}

export async function rootHashQrDataUrl(root: string): Promise<string> {
  return QRCode.toDataURL(root, { width: 256, margin: 1 });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
