// Shield model — PURE helpers only, no tfjs. Split out of mlModel.ts
// (Step 24): Home and Shield used to statically import `modelWarning`
// from mlModel.ts, which dragged the whole loader module (and its
// dynamic-import target bookkeeping) into the main chunk and made the
// lazy load ineffective. These functions need no model and no tfjs, so
// they live here and load with the main chunk; the tfjs loader stays in
// mlModel.ts and is only ever dynamic-imported.
import { tokenize, vectorize } from '../../../ml/tokenizer.mjs';

/** Fraction of the message's tokens that exist in the model vocab (0..1).
 *  The tokenizer lowercases and drops non-alphanumeric runs, so Devanagari
 *  and most Hinglish words are invisible to the model by construction —
 *  a low coverage means the score is built on almost none of the words
 *  the user actually wrote. Pure function, no tfjs needed. */
export function vocabCoverage(text: string, vocab: string[]): number {
  const tokens = [...new Set(tokenize(text))];
  if (tokens.length === 0) return 0;
  const known = new Set(vocab);
  return tokens.filter((t) => known.has(t)).length / tokens.length;
}

export type ModelWarning = 'disagree' | 'low-coverage' | null;

/** When the model score cannot be trusted next to the rules verdict.
 *  'disagree': rules say danger but the model says safe (or vice versa)
 *  — showing the bare score would reassure a victim the rules just
 *  warned. 'low-coverage': most of the message's words are outside the
 *  model's English training vocab, so the score is near-meaningless.
 *  Pure function, unit-tested on the exact E2E danger sentence.
 *  Step 21: "the model says safe/scam" is judged against the model's
 *  own tuned decision threshold (0.65 in the shipped model.json), NOT
 *  a hardcoded 0.5. The threshold is a parameter (default = shipped
 *  model's 0.65) so callers pass the threshold of the model they loaded. */
export function modelWarning(
  level: 'safe' | 'suspicious' | 'danger',
  score: number | null,
  coverage: number,
  threshold = 0.65,
): ModelWarning {
  if (score === null) return null;
  if ((level === 'danger' && score < threshold) || (level === 'safe' && score >= threshold)) return 'disagree';
  if (coverage < 0.5) return 'low-coverage';
  return null;
}

export type ShieldDisplayLevel = 'safe' | 'suspicious' | 'danger' | 'unknown';

/** What the headline may claim. Rules danger/suspicious always lead.
 *  A rules-'safe' verdict only headlines as safe when the model could
 *  actually read the message: low vocab coverage (< 0.5, the same cut
 *  modelWarning uses) or a model score at/above its scam threshold
 *  means "can't reliably assess", never a clean bill of health.
 *  Coverage/score null = model not loaded yet or failed — also not
 *  assessed, so also unknown; the headline upgrades only on evidence. */
export function shieldDisplayLevel(
  level: 'safe' | 'suspicious' | 'danger',
  score: number | null,
  coverage: number | null,
  threshold = 0.65,
): ShieldDisplayLevel {
  if (level !== 'safe') return level;
  if (coverage === null || coverage < 0.5) return 'unknown';
  if (score !== null && score >= threshold) return 'unknown';
  return 'safe';
}

export interface ShieldModelMeta {
  dataset: string;
  datasetUrl: string;
  rows: number;
  testN: number;
  accuracy: number;
  precision: number;
  recall: number;
  /** Decision threshold tuned on VALIDATION only — the cut the
   *  "scored this as a scam/safe" line and modelWarning() must use. */
  threshold: number;
}

export interface ShieldModel {
  /** Scam probability 0..1 for the pasted text. */
  predict: (text: string) => Promise<number>;
  /** Fraction of the text's tokens the model vocab actually knows (0..1). */
  coverage: (text: string) => number;
  meta: ShieldModelMeta;
}

export interface ShieldModelJson {
  modelTopology: unknown;
  weightSpecs: { name: string; shape: number[]; dtype: string }[];
  weightData: string; // base64
  vocab: string[];
  dataset: string;
  datasetUrl: string;
  rows: number;
  threshold: number; // tuned on VALIDATION only, never on test
  metrics: { n: number; accuracy: number; precision: number; recall: number };
}

/** Decode the base64 weightData of a saved model.json into an ArrayBuffer. */
export function decodeWeightData(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

// Re-exported here so the tokenizer-based vectorizer stays with the
// pure helpers; the loader imports it from this module.
export { vectorize };
