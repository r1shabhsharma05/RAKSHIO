import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Step 22 — mic fix pins. The user tested the live mic on his Chrome and
// got the generic "other" error (listenOtherError). Root cause: the
// adapter set processLocally = true, so Chrome 139+ failed start() with
// 'language-not-supported' (no on-device hi-IN pack installed) — an
// error the old code never mapped, never logged, and restarted into an
// 'aborted' loop. These tests stub recognition + getUserMedia and pin
// the fixed behaviour in the real browser.

type RecMode = 'lang-error' | 'aborted-error' | 'nospeech-restart' | 'heard' | 'other-error' | 'heard-interim';

async function micContext(browser: Browser, mode: RecMode) {
  const ctx = await browser.newContext();
  await ctx.addInitScript((modeInner) => {
    const w = window as unknown as Record<string, unknown>;
    w.__recMode = modeInner;
    w.__recs = [];
    w.__starts = 0;
    class FakeRec {
      lang = '';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;

      constructor() {
        (w.__recs as unknown[]).push(this);
      }

      start() {
        w.__starts = ((w.__starts as number) ?? 0) + 1;
        const m = w.__recMode as string;
        setTimeout(() => {
          if (m === 'lang-error') this.onerror?.({ error: 'language-not-supported' });
          else if (m === 'aborted-error') this.onerror?.({ error: 'aborted' });
          else if (m === 'nospeech-restart') this.onerror?.({ error: 'no-speech' });
          else if (m === 'other-error') this.onerror?.({ error: 'bad-grammar' });
          else if (m === 'heard') {
            this.onresult?.({
              resultIndex: 0,
              results: [{ isFinal: true, 0: { transcript: 'mere paise kat gaye' } }],
            });
          } else if (m === 'heard-interim') {
            this.onresult?.({
              resultIndex: 0,
              results: [{ isFinal: false, 0: { transcript: 'mere paise kat gaye' } }],
            });
          }
          if (m !== 'heard' && m !== 'heard-interim') this.onend?.();
        }, 80);
      }

      stop() {}

      abort() {}
    }
    w.SpeechRecognition = FakeRec;
    w.webkitSpeechRecognition = FakeRec;
    // Headless Chromium has no mic device: resolve getUserMedia with a
    // stub stream. The analyser build then throws on the fake stream and
    // requestMicAccess falls back to meter:null — permission is granted,
    // which is the state under test.
    const fakeStream = { getTracks: () => [] as unknown[] };
    try {
      (navigator.mediaDevices as unknown as { getUserMedia: unknown }).getUserMedia = () =>
        Promise.resolve(fakeStream);
    } catch {
      /* leave the real getUserMedia in place */
    }
  }, mode);
  return ctx;
}

async function recStarts(page: Page) {
  return page.evaluate(() => (window as unknown as Record<string, unknown>).__starts as number);
}

async function openVoiceListen(page: Page) {
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Report Fraud (Voice)' }).click();
  await expect(page.getByRole('heading', { name: 'Sun raha hoon — boliye' })).toBeVisible();
}

test('step 22 bug 1: language-not-supported shows its own guidance + diagnostic code + working Retry, and processLocally is never set', async ({
  browser,
}) => {
  const ctx = await micContext(browser, 'lang-error');
  const page = await ctx.newPage();
  await openVoiceListen(page);
  await expect(page.getByText('Is device par is bhasha me awaaz nahi chalti.')).toBeVisible({ timeout: 8000 });
  await expect(page.getByText('Check code: language-not-supported')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Likh kar batayein' })).toBeVisible();
  const processLocallySet = await page.evaluate(() =>
    ((window as unknown as Record<string, unknown>).__recs as Record<string, unknown>[]).some(
      (r) => 'processLocally' in r,
    ),
  );
  expect(processLocallySet).toBe(false);
  expect(await recStarts(page)).toBe(1);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Record<string, unknown>).__starts as number))
    .toBe(2);
  await expect(page.getByText('Check code: language-not-supported')).toBeVisible();
  await ctx.close();
});

test('step 22 bug 2: aborted shows its own guidance and never restarts into a loop', async ({ browser }) => {
  const ctx = await micContext(browser, 'aborted-error');
  const page = await ctx.newPage();
  await openVoiceListen(page);
  await expect(page.getByText('Mic ruk gaya.')).toBeVisible({ timeout: 8000 });
  await expect(page.getByText('Check code: aborted')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await recStarts(page)).toBe(1);
  await ctx.close();
});

test('step 22 bug 2b: no-speech still restarts (silence is not terminal) and shows no error', async ({
  browser,
}) => {
  const ctx = await micContext(browser, 'nospeech-restart');
  const page = await ctx.newPage();
  await openVoiceListen(page);
  // The restart is a loop by design (up to 20 restarts over ~2 min), so
  // the counter races past 2 fast — pin "restarted at least once" and
  // "never past the 20-restart cap" instead of an exact count.
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Record<string, unknown>).__starts as number))
    .toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(1500);
  const starts = await recStarts(page);
  expect(starts).toBeGreaterThanOrEqual(2);
  expect(starts).toBeLessThanOrEqual(21);
  await expect(page.locator('[role="alert"]')).toHaveCount(0);
  await ctx.close();
});

test('step 22 bug 5: Settings mic check hears speech and reports the exact transcript', async ({ browser }) => {
  const ctx = await micContext(browser, 'heard');
  const page = await ctx.newPage();
  await page.goto('/#/settings');
  await expect(page.getByRole('heading', { name: 'Mic check' })).toBeVisible();
  await page.getByRole('button', { name: 'Mic check chalao' }).click();
  await expect(page.getByText('Sunai diya: mere paise kat gaye')).toBeVisible({ timeout: 8000 });
  await ctx.close();
});

test('step 22 bug 5b: Settings mic check names a language-not-supported failure', async ({ browser }) => {
  const ctx = await micContext(browser, 'lang-error');
  const page = await ctx.newPage();
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Mic check chalao' }).click();
  await expect(page.getByText('Is device par is bhasha me awaaz nahi chalti.')).toBeVisible({ timeout: 8000 });
  await expect(page.getByText('Check code: language-not-supported')).toBeVisible();
  await ctx.close();
});

test('step 22 M2: unknown error code shows the generic text WITH a real Retry button + diagnostic code', async ({
  browser,
}) => {
  const ctx = await micContext(browser, 'other-error');
  const page = await ctx.newPage();
  await openVoiceListen(page);
  await expect(page.getByText('Mic se sunne me dikkat aayi. Retry dabayein, ya likh kar batayein.')).toBeVisible({
    timeout: 8000,
  });
  await expect(page.getByText('Check code: bad-grammar')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Likh kar batayein' })).toBeVisible();
  expect(await recStarts(page)).toBe(1);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Record<string, unknown>).__starts as number))
    .toBe(2);
  await ctx.close();
});

test('step 22 M1: Done with nothing heard returns to the report start screen (no trap on a dead mic)', async ({
  browser,
}) => {
  const ctx = await micContext(browser, 'lang-error');
  const page = await ctx.newPage();
  await openVoiceListen(page);
  await expect(page.getByText('Is device par is bhasha me awaaz nahi chalti.')).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Bas, ho gaya — sunna band karein' }).click();
  await expect(page.getByRole('heading', { name: 'Boliye, kya hua?' })).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('heading', { name: 'Sun raha hoon — boliye' })).toHaveCount(0);
  await ctx.close();
});

test('step 22 M1b: Done with interim-only text submits the interim instead of stranding the user', async ({
  browser,
}) => {
  const ctx = await micContext(browser, 'heard-interim');
  const page = await ctx.newPage();
  await openVoiceListen(page);
  await expect(page.getByText('mere paise kat gaye')).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Bas, ho gaya — sunna band karein' }).click();
  await expect(page.getByRole('heading', { name: 'Kitne rupaye gaye?' })).toBeVisible({ timeout: 8000 });
  await ctx.close();
});

test('step 22 axe: Listen screen in English (language error showing) has 0 violations', async ({ browser }) => {
  const ctx = await micContext(browser, 'lang-error');
  const page = await ctx.newPage();
  await page.goto('/#/');
  await page.locator('.gd-lang select').selectOption('en');
  await page.getByRole('button', { name: 'Report Fraud (Voice)' }).click();
  await expect(page.getByRole('heading', { name: 'Listening — please speak' })).toBeVisible();
  await expect(page.getByText('Voice does not work in this language on this device.')).toBeVisible({
    timeout: 8000,
  });
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  await ctx.close();
});

test('step 22 axe: Settings in English (mic check present) has 0 violations', async ({ browser }) => {
  const ctx = await micContext(browser, 'heard');
  const page = await ctx.newPage();
  await page.goto('/#/settings');
  await page.locator('.gd-lang select').selectOption('en');
  await expect(page.getByRole('heading', { name: 'Mic check' })).toBeVisible();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  await ctx.close();
});
