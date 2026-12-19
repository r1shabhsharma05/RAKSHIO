// Shield ML model — on-device TF.js inference, loaded LAZILY (only when
// the user runs a Shield check, never on first load, never blocking 1930).
//
// The model was trained in ml/train.mjs on the REAL labeled merged
// dataset (UCI SMS Spam + Enron spam + phishing emails, 42,612 rows;
// full provenance in ml/README.md). It is an EXTRA signal only: the 16
// rules are still the explanation, and the model score never overrides
// the rules' flags. The model was NOT trained on the 32 Situation
// Guides — those are guides, not training classes.
// Inference is fully on-device; no text leaves the device.
//
// Step 24: the pure helpers (modelWarning, vocabCoverage, types,
// decodeWeightData) moved to mlModelPure.ts. Nothing may statically
// import this module — it is only ever dynamic-imported, so the ~1.1 MB
// TF.js chunk is fetched only when a Shield check actually runs. The
// old idle warm in App.tsx downloaded TF.js + the 808 KB model on every
// visit; that warm is gone — first load stays light, the first Shield
// check loads the model on demand (the rules verdict never waits).
export { modelWarning, shieldDisplayLevel, vocabCoverage, decodeWeightData } from './mlModelPure';
export type { ModelWarning, ShieldModel, ShieldModelJson, ShieldModelMeta } from './mlModelPure';
import { vectorize, vocabCoverage, decodeWeightData } from './mlModelPure';
import type { ShieldModel, ShieldModelJson } from './mlModelPure';

let cached: Promise<ShieldModel | null> | null = null;

/** Lazy-load the model + tfjs. Resolves null (never throws) if it fails. */
export function loadShieldModel(): Promise<ShieldModel | null> {
  if (!cached) {
    cached = (async (): Promise<ShieldModel | null> => {
      try {
        const tf = await import('@tensorflow/tfjs');
        const res = await fetch('/ml/shield-model/model.json');
        if (!res.ok) return null;
        const json = (await res.json()) as ShieldModelJson;
        const model = await tf.loadLayersModel(
          tf.io.fromMemory({
            modelTopology: json.modelTopology,
            weightSpecs: json.weightSpecs,
            weightData: decodeWeightData(json.weightData),
          }),
        );
        const vocab = json.vocab;
        return {
          meta: {
            dataset: json.dataset,
            datasetUrl: json.datasetUrl,
            rows: json.rows,
            testN: json.metrics.n,
            accuracy: json.metrics.accuracy,
            precision: json.metrics.precision,
            recall: json.metrics.recall,
            threshold: json.threshold ?? 0.65,
          },
          predict: async (text: string) => {
            const x = tf.tensor2d([Array.from(vectorize(text, vocab))], [1, vocab.length]);
            const out = model.predict(x) as ReturnType<typeof tf.tensor>;
            const p = (await out.data())[0];
            x.dispose();
            out.dispose();
            return p;
          },
          coverage: (text: string) => vocabCoverage(text, vocab),
        };
      } catch {
        return null;
      }
    })();
  }
  return cached;
}
