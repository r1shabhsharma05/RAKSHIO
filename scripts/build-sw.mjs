// Generates public/sw.js (and dist/sw.js, when dist exists) from
// scripts/sw.template.js. Run as the last step of `npm run build`, so
// the TF.js chunk's hashed filename is known and can be precached.
// The cache version is per-build (UTC build minute + the Shield model
// file's sha256, first 8 chars), so a new deploy always gets a fresh
// cache name without anyone editing it by hand — the old cache is
// deleted by the worker's activate handler.
// Pure Node, no dependencies.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const template = readFileSync(join(root, 'scripts', 'sw.template.js'), 'utf8');
const model = readFileSync(join(root, 'public', 'ml', 'shield-model', 'model.json'));
const modelHash = createHash('sha256').update(model).digest('hex').slice(0, 8);
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
const version = `rakshio-${stamp}-${modelHash}`;
if (!template.includes('__RAKSHIO_CACHE_VERSION__')) {
  throw new Error('sw.template.js is missing the __RAKSHIO_CACHE_VERSION__ placeholder');
}
// The hashed assets are only known after vite build: scan dist/assets
// for every immutable file (js/css/woff2) so they can be precached too
// — otherwise Shield's model (TF.js chunk + loader chunk) could not
// load offline on a fresh install.
let assetLines = '';
const assetsDir = join(root, 'dist', 'assets');
if (existsSync(assetsDir)) {
  assetLines = readdirSync(assetsDir)
    .filter((f) => /\.(js|css|woff2)$/.test(f))
    .sort()
    .map((f) => `  '/assets/${f}',`)
    .join('\n');
}
let out = template.replaceAll('__RAKSHIO_CACHE_VERSION__', version);
out = out.replace(/  '__DIST_ASSETS__',\n?/, assetLines ? `${assetLines}\n` : '');
writeFileSync(join(root, 'public', 'sw.js'), out);
if (existsSync(join(root, 'dist'))) writeFileSync(join(root, 'dist', 'sw.js'), out);
console.log(`sw.js generated: CACHE=${version} assets=${assetLines ? assetLines.split('\n').length : 0}`);
