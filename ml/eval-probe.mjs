// Score the shipped model on the hand-labelled Hinglish probe set
// (ml/hinglish-probe.json) — probe ONLY, never training data, never
// mixed into ml/metrics.json. Usage: node ml/eval-probe.mjs
// [optional path to model.json]. Prints per-item scores + summary.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as tf from '@tensorflow/tfjs';
import { vectorize } from './tokenizer.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const modelPath = process.argv[2] ?? join(ROOT, 'public/ml/shield-model/model.json');
const saved = JSON.parse(readFileSync(modelPath, 'utf8'));
const probe = JSON.parse(readFileSync(join(ROOT, 'ml/hinglish-probe.json'), 'utf8'));
const threshold = saved.threshold ?? 0.5;
const b64buf = Buffer.from(saved.weightData, 'base64');
const weightData = b64buf.buffer.slice(b64buf.byteOffset, b64buf.byteOffset + b64buf.byteLength);
const model = await tf.loadLayersModel(tf.io.fromMemory({
  modelTopology: saved.modelTopology, weightSpecs: saved.weightSpecs, weightData,
}));
let tp = 0, fp = 0, tn = 0, fn = 0;
for (const row of probe) {
  const x = tf.tensor2d([Array.from(vectorize(row.text, saved.vocab))], [1, saved.vocab.length]);
  const p = (await model.predict(x).data())[0];
  x.dispose();
  const pred = p >= threshold ? 1 : 0;
  const y = row.label === 'spam' ? 1 : 0;
  if (pred === 1 && y === 1) tp++;
  else if (pred === 1) fp++;
  else if (y === 1) fn++;
  else tn++;
  console.log(`${(p * 100).toFixed(1).padStart(5)}% ${pred === y ? 'OK  ' : 'MISS'} [${row.label}] (${row.source}) ${row.text.slice(0, 80)}`);
}
const n = probe.length;
console.log(`\nHINGLISH PROBE n=${n} (spam ${tp + fn}, ham ${tn + fp}) threshold=${threshold}`);
console.log(`accuracy ${((tp + tn) / n * 100).toFixed(1)}% precision ${tp + fp ? (tp / (tp + fp) * 100).toFixed(1) : 'n/a'}% recall ${tp + fn ? (tp / (tp + fn) * 100).toFixed(1) : 'n/a'}% (TP ${tp} FP ${fp} TN ${tn} FN ${fn})`);
