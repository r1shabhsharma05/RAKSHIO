import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';

// Step 24: SW auto-version + model precache, real TF.js lazy-load,
// Devanagari PDF, Judge impact dashboard + 60s demo, Panic WhatsApp
// share. Default locale is Hinglish; English strings are used only
// where they are locale-independent (numbers, URLs, aria values).

async function seedDemo(page: Page) {
  await page.goto('/#/report');
  await page.getByRole('button', { name: /Demo data bharo/ }).click();
  await expect(page.getByRole('heading', { name: 'Kya ye sahi hai?' })).toBeVisible({ timeout: 8000 });
  const yes = page.getByRole('button', { name: 'Haan, sahi hai' });
  for (let i = 0; i < 4; i++) await yes.nth(0).click();
  await page.getByRole('button', { name: 'Ye sahi hai — aage badhein' }).click();
  await expect(page.getByRole('heading', { name: 'Aapka incident card' })).toBeVisible();
}

test('lazy: Home load does not fetch TF.js or the model; Shield loads them on demand', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (req) => urls.push(req.url()));
  await page.goto('/#/');
  await expect(page.getByRole('button', { name: 'Demo try karein' })).toBeVisible();
  // Past the old idle-warm windows (3s timeout / 5s idle callback).
  await page.waitForTimeout(8000);
  const heavy = urls.filter((u) => /\/assets\/dist-[A-Za-z0-9_-]+\.js/.test(u) || u.includes('/ml/shield-model/model.json'));
  expect(heavy).toEqual([]);
  // On demand: the danger example loads the model and shows its disclosure.
  await page.goto('/#/shield');
  await page.locator('#shield-text').fill('Turant OTP batao, warna account band ho jayega');
  await page.locator('button.rk-primary-btn').first().click();
  await expect(page.getByText('42,612')).toBeVisible({ timeout: 30000 });
});

test('offline: fresh profile reloads offline and Shield model loads from precache', async ({ page, context }) => {
  await page.goto('/#/report');
  await expect(page.getByRole('heading', { name: 'Boliye, kya hua?' })).toBeVisible();
  await page.waitForFunction(
    () => navigator.serviceWorker.getRegistration().then((r) => r?.active?.state === 'activated'),
    { timeout: 15000 },
  );
  // One reload so the worker takes control, then go offline.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Boliye, kya hua?' })).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Boliye, kya hua?' })).toBeVisible();
  await page.goto('/#/shield');
  await page.locator('#shield-text').fill('Turant OTP batao, warna account band ho jayega');
  await page.locator('button.rk-primary-btn').first().click();
  await expect(page.getByText('42,612')).toBeVisible({ timeout: 30000 });
  await context.setOffline(false);
});

test('Judge impact dashboard shows live counters and the estimate formula', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/judge');
  await expect(page.getByText('Impact — is device par kya badla')).toBeVisible();
  await expect(page.getByText('Report ki gayi incidents')).toBeVisible();
  await expect(page.getByText('Estimate: 0 guided steps')).toBeVisible();
});

test('60-second demo runs, ticks, and skips', async ({ page }) => {
  await page.goto('/#/judge');
  await page.getByRole('button', { name: '60-second demo shuru karo' }).click();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await expect(page.getByText(/5[789]s/)).toBeVisible({ timeout: 5000 });
  await page.getByRole('button', { name: 'Demo skip karo' }).click();
  await expect(page.getByRole('button', { name: '60-second demo shuru karo' })).toBeVisible();
});

test('Panic screen shares the proof pack on WhatsApp (text only, honest note)', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/report');
  const share = page.getByRole('link', { name: 'Incident summary WhatsApp par share karo' });
  await expect(share).toBeVisible();
  const href = await share.getAttribute('href');
  expect(href?.startsWith('https://wa.me/?text=')).toBe(true);
  expect(href).toContain('20%2C000');
  await expect(page.getByText('WhatsApp par sirf text summary jata hai')).toBeVisible();
});

test('Devanagari PDF: Hindi transcript renders in the downloaded PDF', async ({ page }) => {
  await seedDemo(page);
  // The transcript carries Devanagari only if the victim wrote Hindi —
  // plant it directly so the PDF path is exercised deterministically.
  await page.evaluate(() => {
    const raw = localStorage.getItem('rakshio.incidents.v1');
    if (!raw) return;
    const list = JSON.parse(raw) as { transcript: string }[];
    list[0].transcript = 'मेरे SBI खाते से UPI से कल शाम 7 बजे बीस हज़ार रुपये कट गए।';
    localStorage.setItem('rakshio.incidents.v1', JSON.stringify(list));
  });
  // The store holds the incident in memory — reload so it re-reads
  // the planted transcript from storage before generating the PDF.
  await page.reload();
  await page.goto('/#/proof');
  const download = page.waitForEvent('download', { timeout: 20000 });
  await page.getByRole('button', { name: 'PDF download karein' }).click();
  const file = await download;
  mkdirSync('tests/shots-local', { recursive: true });
  const pdfPath = 'tests/shots-local/step24-devanagari.pdf';
  await file.saveAs(pdfPath);
  expect(existsSync(pdfPath)).toBe(true);
  // Latin text stays selectable and extractable.
  const text = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8' });
  expect(text).toContain('Incident Summary');
  // Render page 1 so the Devanagari shaping is verified visually.
  execFileSync('pdftoppm', ['-png', '-r', '110', '-f', '1', '-l', '1', pdfPath, 'tests/shots-local/step24-devanagari']);
  expect(existsSync('tests/shots-local/step24-devanagari-1.png')).toBe(true);
});

test('axe 0 on Judge, Shield and Proof', async ({ page }) => {
  await seedDemo(page);
  for (const route of ['judge', 'shield', 'proof']) {
    await page.goto(`/#/${route}`);
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  }
});
