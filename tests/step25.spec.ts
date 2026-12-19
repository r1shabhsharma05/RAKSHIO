import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Step 25 — E2E #9 findings, one fix pass. Runs against the verify config
// (preview on 4175). Default locale is Hinglish; English strings are used
// only where the test switched the language first.

async function seedDemo(page: Page) {
  await page.goto('/#/report');
  await page.getByRole('button', { name: /Demo data bharo/ }).click();
  await expect(page.getByRole('heading', { name: 'Kya ye sahi hai?' })).toBeVisible({ timeout: 8000 });
  const yes = page.getByRole('button', { name: 'Haan, sahi hai' });
  for (let i = 0; i < 4; i++) await yes.nth(0).click();
  await page.getByRole('button', { name: 'Ye sahi hai — aage badhein' }).click();
  await expect(page.getByRole('heading', { name: 'Aapka incident card' })).toBeVisible();
}

type RecMode = 'silent' | 'heard-interim';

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
          if (m === 'heard-interim') {
            this.onresult?.({
              resultIndex: 0,
              results: [{ isFinal: false, 0: { transcript: 'mere paise kat gaye' } }],
            });
          }
          // 'silent': nothing ever fires — the mic stays open with no
          // speech, which is the E2E #9 N3 case (timer ran to 02:18).
        }, 80);
      }

      stop() {}

      abort() {}
    }
    w.SpeechRecognition = FakeRec;
    w.webkitSpeechRecognition = FakeRec;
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

// B7: the on-typing ack warning names BOTH 229 and 329. (The live v14
// bundle already contained the full string — the E2E quote was the first
// wrapped line. This pins the requirement so a future shortening is
// caught, in both locales, and that 229 still saves clean.)
test('step 25 B7: ack warning names 229 on-typing, and 229 saves without a warning', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/portal');
  await page.getByLabel(/Ack number|acknowledgement/i).fill('abc');
  await expect(page.getByRole('alert').first()).toContainText('229');
  await expect(page.getByRole('alert').first()).toContainText('329');
  await page.locator('.gd-lang select').selectOption('en');
  await expect(page.getByText(/starting 329 \(1930\) or 229 \(portal\)/)).toBeVisible();
  await page.getByLabel(/Ack number|acknowledgement/i).fill('22912345678901');
  await expect(page.getByText(/starting 329 \(1930\) or 229 \(portal\)/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Ack number saved')).toBeVisible();
  await page.screenshot({ path: 'tests/shots-local/step25-ack-en.png' });
});

// N1: the rail fits the viewport and no icon is ever half-clipped — the
// cap is quantized to whole icons (47px per icon + 4px top padding).
test('step 25 N1: side rail fits at 1366x577 and 1034x633, no half-cut icon', async ({ page }) => {
  for (const [w, h] of [[1366, 577], [1034, 633]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/#/');
    await page.waitForTimeout(1200);
    const m = await page.evaluate(() => {
      const rail = document.querySelector('.gd-dock-side') as HTMLElement;
      const rr = rail.getBoundingClientRect();
      const links = [...rail.querySelectorAll('a')].map((a) => a.getBoundingClientRect());
      const partial = links.filter((r) => {
        const inside = r.top >= rr.top - 0.5 && r.bottom <= rr.bottom + 0.5;
        const outside = r.bottom <= rr.top + 0.5 || r.top >= rr.bottom - 0.5;
        return !inside && !outside;
      }).length;
      return { railBottom: rr.bottom, viewportH: innerHeight, partial, linkCount: links.length };
    });
    expect(m.linkCount).toBe(13);
    expect(m.railBottom).toBeLessThanOrEqual(h);
    expect(m.partial, `half-cut icon at ${w}x${h}`).toBe(0);
    await page.screenshot({ path: `tests/shots-local/step25-rail-${w}.png` });
  }
});

// N1b: the rail scrolls the active link into view — Guide (13th) must be
// fully inside the rail's visible box on the Guide page.
test('step 25 N1b: rail scrolls the active Guide link into view at 1366x577', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 577 });
  await page.goto('/#/guide');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const rail = document.querySelector('.gd-dock-side') as HTMLElement;
        const link = rail.querySelector('a[href="#/guide"]') as HTMLElement;
        const rr = rail.getBoundingClientRect();
        const lr = link.getBoundingClientRect();
        return lr.top >= rr.top - 0.5 && lr.bottom <= rr.bottom + 0.5;
      }),
    )
    .toBe(true);
});

// N2: the bottom dock's active link gets the same white pill the side
// dock's indicator gives its active link — visible in both themes.
test('step 25 N2: bottom-nav active icon has a visible pill in dark and light', async ({ page }) => {
  await seedDemo(page);
  // Dark: the old bug was black ink (#000) on a near-black rail.
  await page.getByRole('button', { name: 'Dark theme par jayein' }).click();
  await expect(page.locator('.gd-app')).toHaveAttribute('data-theme', 'dark');
  for (const route of ['/#/report', '/#/incidents', '/#/vault', '/#/settings']) {
    await page.goto(route);
    const style = await page.evaluate(() => {
      const a = document.querySelector('.gd-dock-bottom a[aria-current="page"]') as HTMLElement;
      const cs = getComputedStyle(a);
      return { bg: cs.backgroundColor, color: cs.color };
    });
    expect(style.bg, `${route} dark pill`).toBe('rgb(250, 250, 250)');
    expect(style.color, `${route} dark ink`).toBe('rgb(0, 0, 0)');
  }
  await page.goto('/#/report');
  await page.screenshot({ path: 'tests/shots-local/step25-bottomnav-dark.png' });
  // Light: same pill treatment, light values.
  await page.getByRole('button', { name: 'Light theme par jayein' }).click();
  await expect(page.locator('.gd-app')).toHaveAttribute('data-theme', 'light');
  await page.goto('/#/report');
  const light = await page.evaluate(() => {
    const a = document.querySelector('.gd-dock-bottom a[aria-current="page"]') as HTMLElement;
    const cs = getComputedStyle(a);
    return { bg: cs.backgroundColor, color: cs.color };
  });
  expect(light.bg).toBe('rgb(255, 249, 243)');
  expect(light.color).toBe('rgb(36, 27, 23)');
});

// N3: the 2-minute cap is enforced — nothing heard, the mic stops at
// 02:00 with the timeout state (not 02:18 and still listening).
test('step 25 N3: Listen auto-stops at 2:00 with nothing heard', async ({ browser }) => {
  const ctx = await micContext(browser, 'silent');
  const page = await ctx.newPage();
  await page.clock.install();
  await openVoiceListen(page);
  // NOTE: clock.fastForward fires each due timer AT MOST ONCE — the 1s
  // interval would tick once in 122s of virtual time. runFor fires all
  // callbacks, so the cap is actually exercised.
  // At 119s it must still be listening — the cap is 120s, not earlier.
  await page.clock.runFor(119000);
  await expect(page.getByRole('heading', { name: 'Sun raha hoon — boliye' })).toBeVisible();
  await expect(page.getByText('2 minute poore ho gaye')).toHaveCount(0);
  await page.clock.runFor(3000);
  await expect(page.getByText('2 minute poore ho gaye')).toBeVisible({ timeout: 8000 });
  await expect(page.getByText('02:00')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Likh kar batayein' })).toBeVisible();
  // The listener really stopped: exactly one recognition start, and the
  // timer stays frozen at 02:00 in real time too.
  expect(await recStarts(page)).toBe(1);
  await page.waitForTimeout(2000);
  await expect(page.getByText('02:00')).toBeVisible();
  // Retry restarts the count from 00:00.
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText('00:00')).toBeVisible({ timeout: 8000 });
  await ctx.close();
});

// N3b: with interim speech heard, the cap submits it like Done does.
test('step 25 N3b: Listen cap submits interim speech instead of stranding the user', async ({ browser }) => {
  const ctx = await micContext(browser, 'heard-interim');
  const page = await ctx.newPage();
  await page.clock.install();
  await openVoiceListen(page);
  await page.clock.runFor(122000);
  await expect(page.getByRole('heading', { name: 'Kitne rupaye gaye?' })).toBeVisible({ timeout: 8000 });
  await ctx.close();
});

// N4: the MicTest silent result names the real button (Retry) and never
// claims the test is still listening or that text can be typed below.
test('step 25 N4: mic check silent result shows its own copy + a Retry button', async ({ browser }) => {
  const ctx = await micContext(browser, 'silent');
  const page = await ctx.newPage();
  await page.goto('/#/settings');
  await expect(page.getByRole('heading', { name: 'Mic check' })).toBeVisible();
  await page.getByRole('button', { name: 'Mic check chalao' }).click();
  await expect(page.getByText('10 second me kuch suna nahi gaya.')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Paas aakar tez awaaz me bolein, phir Retry dabayein.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByText('Mic check chalao')).toHaveCount(0);
  await ctx.close();
});

// Axe 0 on the changed screens: Portal (warning showing), Shield
// (dark), Settings (EN), Home (dark — rail + bottom nav).
test('step 25 axe: portal, shield dark, settings EN, home dark', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/portal');
  await page.getByLabel(/Ack number|acknowledgement/i).fill('abc');
  await expect(page.getByText(/329 \(1930\) ya 229 \(portal\)/)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/#/shield');
  await page.getByRole('button', { name: 'Dark theme par jayein' }).click();
  await expect(page.locator('.gd-app')).toHaveAttribute('data-theme', 'dark');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/#/settings');
  await page.locator('.gd-lang select').selectOption('en');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/#/');
  // The Home content fades in from opacity 0.55 (GSAP, 0.32s) — axe
  // blends opacity into contrast, so running it mid-fade flags every
  // text node. Wait the transition out first; this is a test-timing
  // artifact, not a real contrast bug (computed colors pass at opacity 1).
  await page.waitForTimeout(600);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
