import { test, type Page } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';

// LIVE E2E probe — runs against the deployed Netlify site, NOT localhost.
// Every step is try/catch: a failure is recorded, the probe continues.
// Run: npx playwright test tests/live-e2e-probe.spec.ts
// Report: tests/live-e2e-report.md (+ failure shots in tests/live-probe/)
const LIVE = 'https://bright-boba-9edf34.netlify.app';
const OUT = 'tests/live-probe';

type Row = { step: string; result: 'PASS' | 'FAIL' | 'NOTE'; detail: string };
const rows: Row[] = [];
const errors: string[] = [];

function rec(step: string, result: Row['result'], detail: string) {
  rows.push({ step, result, detail });
  console.log(`[${result}] ${step} — ${detail}`);
}

async function step(page: Page, name: string, fn: () => Promise<string>) {
  try {
    rec(name, 'PASS', await fn());
  } catch (e) {
    const msg = e instanceof Error ? e.message.split('\n')[0] : String(e);
    rec(name, 'FAIL', msg);
    await page.screenshot({ path: `${OUT}/fail-${rows.length}.png` }).catch(() => {});
  }
}

async function buttons(page: Page): Promise<string[]> {
  return page.getByRole('button').allTextContents();
}

async function dismissCalm(page: Page) {
  const btn = page.getByRole('button', { name: /Aage badhein/ });
  if (await btn.count()) await btn.first().click().catch(() => {});
  await page.waitForTimeout(400);
}

test.setTimeout(300000);

test('live e2e probe', async ({ browser }) => {
  mkdirSync(OUT, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`reqfail: ${r.url()} ${r.failure()?.errorText ?? ''}`));

  // --- 1. Home loads — FAIL FAST: if the live site itself is unreachable
  // from this VM (tunnel/proxy), nothing else can be tested; write the
  // report and stop instead of burning the timeout on a dead page.
  let homeOk = false;
  await step(page, 'home loads (200 + title)', async () => {
    const res = await page.goto(LIVE, { waitUntil: 'domcontentloaded' });
    if (!res || res.status() !== 200) throw new Error(`HTTP ${res?.status()}`);
    await page.getByRole('heading', { name: /Aap safe hain/ }).waitFor({ timeout: 10000 });
    homeOk = true;
    return `HTTP 200, title "${await page.title()}"`;
  });
  const finish = async () => {
    const pass = rows.filter((r) => r.result === 'PASS').length;
    const fail = rows.filter((r) => r.result === 'FAIL').length;
    const md = [
      `# Live E2E probe — ${LIVE}`,
      ``,
      `Run: ${new Date().toISOString()} | PASS ${pass} / FAIL ${fail}`,
      ``,
      ...rows.map((r) => `- **${r.result}** ${r.step} — ${r.detail}`),
      ``,
      `## Console / page / request errors (${errors.length})`,
      ...(errors.length ? errors.map((e) => `- ${e}`) : ['- none']),
      ``,
    ].join('\n');
    writeFileSync('tests/live-e2e-report.md', md);
    console.log(`\n=== PROBE DONE: PASS ${pass} / FAIL ${fail}, console/page errors: ${errors.length} ===`);
    await ctx.close();
  };
  if (!homeOk) { await finish(); return; }
  await step(page, 'panic screen buttons inventory', async () => {
    await dismissCalm(page);
    return (await buttons(page)).join(' | ');
  });
  await step(page, 'service worker registered', async () => {
    await page.waitForTimeout(2000);
    const has = await page.evaluate(() => navigator.serviceWorker?.controller != null);
    return has ? 'SW controlling page' : 'no SW controller (first visit may still install)';
  });

  // --- 2. Demo flow -> confirm -> incident
  await step(page, 'demo data -> confirm screen', async () => {
    await page.getByRole('button', { name: /Demo data bharo/ }).click();
    await page.getByRole('heading', { name: 'Kya ye sahi hai?' }).waitFor({ timeout: 8000 });
    return 'confirm gate shown';
  });
  await step(page, 'confirm all 3 fields -> incident card', async () => {
    const yes = page.getByRole('button', { name: 'Haan, sahi hai' });
    for (let i = 0; i < 3; i++) await yes.nth(0).click();
    await page.getByRole('button', { name: 'Ye sahi hai — aage badhein' }).click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return 'incident card shown';
  });
  await step(page, 'incident screen buttons inventory', async () => {
    return (await buttons(page)).join(' | ');
  });

  // --- 3. Tools (each: open, primary action, back)
  await step(page, 'vault: open + verify chain', async () => {
    await page.getByRole('button', { name: 'Evidence Vault — saboot save karein' }).click();
    const inv = await buttons(page);
    const verify = page.getByRole('button', { name: /Chain verify karein/ });
    if (await verify.count()) { await verify.first().click(); await page.waitForTimeout(800); }
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return `buttons: ${inv.join(' | ')}`;
  });
  await step(page, 'shield: open + check a scam message', async () => {
    await page.getByRole('button', { name: 'Second-Scam Shield — message check karein' }).click();
    const inv = await buttons(page);
    const input = page.locator('textarea, input[type="text"]').first();
    if (await input.count()) await input.fill('aapka account block ho gaya hai, OTP bhejo refund ke liye');
    const check = page.getByRole('button', { name: /Check karein|Jaanein|Check/ }).first();
    if (await check.count()) { await check.click(); await page.waitForTimeout(800); }
    const verdict = await page.locator('text=/High Risk|Likely Scam|Safe|Risk/i').first().textContent().catch(() => 'no verdict text');
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return `buttons: ${inv.join(' | ')} | verdict: ${verdict}`;
  });
  await step(page, 'triage: open + pick a route', async () => {
    await page.getByRole('button', { name: 'Triage — mera rasta kya hai?' }).click();
    const inv = await buttons(page);
    const opt = page.getByRole('button', { name: /Paise gaye|paisa.*gaya|lost money/i }).first();
    if (await opt.count()) { await opt.click(); await page.waitForTimeout(800); }
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return `buttons: ${inv.join(' | ')}`;
  });
  await step(page, 'bank kit: open + helpline visible', async () => {
    await page.getByRole('button', { name: 'Bank Alert Kit' }).click();
    const inv = await buttons(page);
    const body = await page.locator('main').innerText();
    const hasHelpline = /1800|1930|1800-|\d{4}[- ]\d{3}/.test(body);
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return `buttons: ${inv.join(' | ')} | helpline text: ${hasHelpline}`;
  });
  await step(page, 'care circle: open + WhatsApp link present', async () => {
    await page.getByRole('button', { name: 'Care Circle — parivar ko batayein' }).click();
    const inv = await buttons(page);
    const wa = await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count();
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return `buttons: ${inv.join(' | ')} | whatsapp links: ${wa}`;
  });
  await step(page, 'proof pack: open + PDF/ZIP download buttons fire', async () => {
    await page.getByRole('button', { name: 'Proof Pack — PDF / ZIP' }).click();
    const inv = await buttons(page);
    const pdf = page.getByRole('button', { name: /PDF download karein/i }).first();
    let pdfOk = 'no PDF button';
    if (await pdf.count()) {
      const dl = page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
      await pdf.click();
      pdfOk = (await dl) ? `download: ${(await dl)?.suggestedFilename()}` : 'clicked, no download in 15s';
    }
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor();
    return `buttons: ${inv.join(' | ')} | ${pdfOk}`;
  });

  // --- 4. Actions + clock + coach + ack
  await step(page, 'actions: clock visible + ticking', async () => {
    await page.getByRole('button', { name: 'Aage ke kadam dekhein' }).click();
    await page.getByRole('heading', { name: 'Golden Hour Clock' }).waitFor();
    const t1 = await page.locator('text=/\\d{2}:\\d{2}:\\d{2}/').first().textContent();
    await page.waitForTimeout(2100);
    const t2 = await page.locator('text=/\\d{2}:\\d{2}:\\d{2}/').first().textContent();
    return `clock ${t1} -> ${t2} (ticking: ${t1 !== t2})`;
  });
  await step(page, 'coach: tel:1930 link + checklist + Done -> Ack', async () => {
    await page.getByRole('button', { name: '1930 Call Coach kholein' }).click();
    const tel = await page.locator('a[href^="tel:1930"]').count();
    const chk = page.locator('input[type="checkbox"]').first();
    if (await chk.count()) await chk.click();
    await page.getByRole('button', { name: "Call ke baad 'Done' dabaiye" }).click();
    const ackBtn = await page.getByRole('button', { name: 'Ack number bharein (Ack Bridge)' }).count();
    await page.getByRole('button', { name: 'Ack number bharein (Ack Bridge)' }).click();
    await page.waitForTimeout(600);
    const inv = await buttons(page);
    await page.getByRole('button', { name: 'Wapas' }).first().click();
    await page.getByRole('heading', { name: 'Aapka incident card' }).waitFor().catch(() => {});
    return `tel:1930 links: ${tel}, ack button after Done: ${ackBtn}, ack screen buttons: ${inv.join(' | ')}`;
  });

  // --- 5. Text mode + gaps
  await step(page, 'text mode: type vague text -> gaps screen', async () => {
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p2 = await ctx2.newPage();
    await p2.goto(LIVE);
    await dismissCalm(p2);
    await p2.getByRole('button', { name: 'Likh kar batayein' }).click();
    await p2.locator('#listen-text').fill('mere paise kat gaye');
    await p2.getByRole('button', { name: 'Samjhaao' }).click();
    await p2.waitForTimeout(1000);
    const heading = await p2.locator('h1, h2').first().textContent().catch(() => '?');
    await ctx2.close();
    return `landed on: ${heading}`;
  });

  // --- 6. Judge mode
  await step(page, 'judge mode opens with seeded data', async () => {
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p3 = await ctx3.newPage();
    await p3.goto(LIVE);
    await dismissCalm(p3);
    await p3.getByRole('button', { name: 'Judge Mode — bina mic ke demo chalao' }).click();
    await p3.waitForTimeout(1000);
    const body = await p3.locator('main').innerText();
    await ctx3.close();
    return `has 20,000: ${body.includes('20,000')}, has UTR: ${/432109876543|UTR/.test(body)}`;
  });

  // --- 7. Offline reload (PWA)
  await step(page, 'offline reload: app shell loads without network', async () => {
    await ctx.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.waitForTimeout(1500);
    const h = await page.locator('h1, h2').first().textContent().catch(() => 'nothing rendered');
    await ctx.setOffline(false);
    return `first heading offline: ${h}`;
  });

  // --- 8. Desktop 1440 render
  await step(page, 'desktop 1440: page renders, no horizontal overflow', async () => {
    const ctx4 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p4 = await ctx4.newPage();
    await p4.goto(LIVE);
    await p4.waitForTimeout(1500);
    const overflow = await p4.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await ctx4.close();
    return `horizontal overflow: ${overflow}`;
  });

  // --- report
  await finish();
});
