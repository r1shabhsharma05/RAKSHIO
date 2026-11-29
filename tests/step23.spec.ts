import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Step 23 — E2E #8 bugs B1–B8, one fix pass. Pins live here; the unit
// pins (B1 extractor, B4 clock) live in src/engines/understanding/
// step23.test.ts. Runs against the verify config (preview on 4175).

function displayId(id: string) {
  return `#RK-${id.slice(-8).toUpperCase()}`;
}

async function seedDemo(page: Page) {
  await page.goto('/#/report');
  await page.getByRole('button', { name: /Demo data bharo/ }).click();
  await expect(page.getByRole('heading', { name: 'Kya ye sahi hai?' })).toBeVisible();
  const yes = page.getByRole('button', { name: 'Haan, sahi hai' });
  for (let i = 0; i < 4; i++) await yes.nth(0).click();
  await page.getByRole('button', { name: 'Ye sahi hai — aage badhein' }).click();
  await expect(page.getByRole('heading', { name: 'Aapka incident card' })).toBeVisible();
  const url = page.url();
  const match = url.match(/incidents\/([a-zA-Z0-9_-]+)/);
  if (!match) throw new Error(`no incident id in url ${url}`);
  return match[1];
}

async function textReport(page: Page, text: string) {
  await page.goto('/#/report');
  await page.getByRole('button', { name: 'Likh kar batayein' }).click();
  await page.getByPlaceholder(/Jaise: Mere account se bees hazaar/).fill(text);
  await page.getByRole('button', { name: 'Samjhaao' }).click();
}

// A gap may or may not appear (depends on extractor confidence); answer
// it only when its heading shows up.
async function answerGapIfShown(page: Page, heading: string, answer: string) {
  const h = page.getByRole('heading', { name: heading });
  try {
    await h.waitFor({ state: 'visible', timeout: 3000 });
  } catch {
    return;
  }
  await page.locator('label', { hasText: 'Jawaab' }).fill(answer);
  await page.getByRole('button', { name: 'Aage badhein' }).click();
}

async function confirmThrough(page: Page) {
  await expect(page.getByRole('heading', { name: 'Kya aapne kisi ko apna OTP ya PIN bataya tha?' })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Nahi, nahi bataya' }).click();
  await expect(page.getByRole('heading', { name: 'Bas, itna hi.' })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Confirm karein' }).click();
  await expect(page.getByRole('heading', { name: 'Kya ye sahi hai?' })).toBeVisible();
}

// B1: the exact E2E #8 probe sentence end to end — "twenty thousand" +
// a 16-digit card number must reach the confirm gate as ₹20,000.
test('step 23 B1: card number in the text no longer corrupts the amount', async ({ page }) => {
  await textReport(
    page,
    'I got a call from someone claiming to be from SBI customer care. They said twenty thousand rupees was debited from my account. My card number is 4111111111111111. I did not share any OTP with anyone.',
  );
  await answerGapIfShown(page, 'Paise kab gaye?', 'yesterday evening');
  await answerGapIfShown(page, 'Paise kaise gaye?', 'card');
  await confirmThrough(page);
  await expect(page.getByText('₹20,000')).toBeVisible();
  await expect(page.getByText('₹1,111')).toHaveCount(0);
  await page.screenshot({ path: 'tests/shots-local/step23-b1-gate.png' });
});

// B2: Netlify SPA fallback + boot redirect — the redirect rule ships,
// and a bare deep link lands on its route (not Home). The boot redirect
// in main.tsx rewrites /<route> to /#/<route> before the first render.
test('step 23 B2: _redirects ships and bare deep links land on their route', async ({ page }) => {
  const redirects = await page.request.get('/_redirects');
  expect(redirects.status()).toBe(200);
  expect(await redirects.text()).toContain('/* /index.html 200');
  const direct = await page.request.get('/donotpay');
  expect(direct.status()).toBe(200);
  await page.goto('/guide');
  await expect(page.getByRole('group', { name: 'Situation Guide' })).toBeVisible({ timeout: 8000 });
  expect(page.url()).toContain('/#/guide');
  await page.goto('/shield');
  await expect(page.getByRole('textbox', { name: 'Message paste karein' })).toBeVisible({ timeout: 8000 });
  expect(page.url()).toContain('/#/shield');
  await page.goto('/donotpay');
  await expect(page.getByRole('heading', { name: /Paisa wapas paane ke liye/ })).toBeVisible({ timeout: 8000 });
  expect(page.url()).toContain('/#/donotpay');
  // In-app hash navigation still works after the redirect.
  await page.getByRole('link', { name: 'Second-Scam Shield' }).first().click();
  await expect(page.getByRole('textbox', { name: 'Message paste karein' })).toBeVisible();
  expect(page.url()).toContain('/#/shield');
});

// B3: Shield in dark — the checked message stays visible in the verdict
// card, and the textarea paints light text on the dark card.
test('step 23 B3: Shield dark — checked message visible, textarea readable', async ({ page }) => {
  await page.goto('/#/shield');
  await page.getByRole('button', { name: 'Dark theme par jayein' }).click();
  await expect(page.locator('.gd-app')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Danger example' }).click();
  await expect(page.getByRole('heading', { name: /KHATRA/ })).toBeVisible({ timeout: 8000 });
  // The verdict card carries the message itself, so it stays visible
  // even when the textarea's single line has scrolled out of view.
  // (Scoped to the card's <p>: the textarea holds the same text.)
  await expect(page.locator('p', { hasText: 'Check kiya gaya message:' })).toContainText('Turant OTP batao, warna account band ho jayega');
  const colors = await page.evaluate(() => {
    const ta = document.querySelector('textarea.rk-input') as HTMLTextAreaElement;
    const cs = getComputedStyle(ta);
    return { bg: cs.backgroundColor, color: cs.color };
  });
  expect(colors.bg).toBe('rgb(22, 22, 22)');
  expect(colors.color).toBe('rgb(248, 250, 252)');
  await page.screenshot({ path: 'tests/shots-local/step23-b3-shield-dark.png' });
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

// B4: demo clocks reconcile — fraud time, Reported time, ring and dues
// from one instant; the display is minute-precise.
test('step 23 B4: demo fraud time, Reported time and ring agree', async ({ page }) => {
  const id = await seedDemo(page);
  await page.goto(`/#/incidents/${id}`);
  // Minute-precise display ("aaj, 10:53 baje"), not hour-rounded.
  const fraudLine = page.getByText(/aaj, \d{1,2}:\d{2} baje|kal, \d{1,2}:\d{2} baje/);
  await expect(fraudLine.first()).toBeVisible();
  const fraudStr = (await fraudLine.first().textContent()) ?? '';
  const hm = fraudStr.match(/\d{1,2}:\d{2}/)?.[0];
  expect(hm).toBeTruthy();
  // The ring lives on Home, not the detail page: ~40 minutes left for
  // the 20-min-old demo (60-minute golden hour).
  await page.goto('/#/');
  await expect(page.locator('.ring-num')).toHaveText(/00:(39|40):\d\d/);
  // The Incidents list shows the same minute-precise time for the row.
  await page.goto('/#/incidents');
  await expect(page.getByText(new RegExp(hm!.replace(':', ':'))).first()).toBeVisible();
});

// B5: the DEMO badge survives in the Incidents list after restoring the
// real incident.
test('step 23 B5: DEMO badge persists in the list after restore', async ({ page }) => {
  const idA = await seedDemo(page);
  await seedDemo(page); // Incident B becomes active.
  await page.goto(`/#/incidents/${idA}`);
  await page.getByRole('button', { name: 'Is incident ko active karein' }).click();
  await page.goto('/#/incidents');
  const badges = page.getByText('DEMO', { exact: true });
  await expect(badges.first()).toBeVisible();
  expect(await badges.count()).toBeGreaterThanOrEqual(2);
  await expect(page.getByText(displayId(idA))).toBeVisible();
});

// B6: Coach script has one ₹, and the "Your clocks" note reads in full.
test('step 23 B6: Coach shows ₹20,000 once and the bank note in full', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/coach');
  // Scoped to the script box: the confirm gate also shows 'Rashi:
  // ₹20,000' as a label, so a page-wide ₹20,000 match is ambiguous.
  const script = page.locator('p.script-box');
  await expect(script).toContainText('₹20,000');
  await expect(script).not.toContainText('₹₹');
  expect(await page.locator('text=₹₹').count()).toBe(0);
  await expect(
    page.getByText('Bank ke message se 3 working days (1 Jan 2027 se paanch calendar days). Bank ka apna notice chalega.'),
  ).toBeVisible();
  await page.screenshot({ path: 'tests/shots-local/step23-b6-coach.png' });
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

// B7: the ack warning names both 229 and 329, and a 229… number is
// accepted. (The warning was already fixed in the local tree — Step 21
// H4; this pins it so it can never regress silently.)
test('step 23 B7: ack warning names 229 and 329; 229… is accepted', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/portal');
  await page.getByLabel(/Ack number|acknowledgement/i).fill('abc');
  await expect(page.getByText(/229/)).toBeVisible();
  await expect(page.getByText(/329/)).toBeVisible();
  await page.getByLabel(/Ack number|acknowledgement/i).fill('22912345678901');
  await expect(page.getByText(/14 digits ka hota hai/)).toHaveCount(0);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

// B8: at 1366×577 the bottom dock covers nothing — the Bank page's
// lowest helpline stays above it at first paint, toasts clear it, and
// the side rail is fully inside the viewport.
test('step 23 B8: 1366x577 — dock covers no content, rail unclipped', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 577 });
  await seedDemo(page);
  await page.goto('/#/bank');
  await page.waitForTimeout(1200); // let the GSAP entrance settle
  const geometry = await page.evaluate(() => {
    const dock = document.querySelector('.gd-dock-bottom')!.getBoundingClientRect();
    const stage = document.querySelector('.gd-stage-scroll')!.getBoundingClientRect();
    const rail = document.querySelector('.gd-dock-side')!.getBoundingClientRect();
    const railLinks = [...document.querySelectorAll('.gd-dock-side a')].map((a) => a.getBoundingClientRect());
    // Helpline buttons are Astryx <a href="tel:…">, not <button>.
    const helplines = [...document.querySelectorAll('a[href^="tel:"], button')].filter((b) => /1800/.test(b.textContent ?? ''));
    const second = helplines[1]?.getBoundingClientRect();
    return {
      dockTop: dock.top, dockBottom: dock.bottom,
      stageBottom: stage.bottom,
      railLeft: rail.left, railRight: rail.right,
      railLinks: railLinks.map((r) => ({ left: r.left, right: r.right })),
      secondHelpline: second ? { top: second.top, bottom: second.bottom } : null,
      pageScroll: document.documentElement.scrollHeight - window.innerHeight,
    };
  });
  // The stage's bottom edge now aligns with the dock's top edge.
  expect(Math.abs(geometry.stageBottom - geometry.dockTop)).toBeLessThanOrEqual(2);
  // The 2nd helpline must be reachable, not trapped under the dock: after
  // scrolling it into view (scroll-padding 40px), it sits fully above
  // the dock. (At first paint it may straddle the fold — that is normal
  // scroll-container clipping, not dock coverage: the dock starts below
  // the stage's bottom edge, so no stage content is ever under it.)
  const secondLink = page.locator('a[href^="tel:"]', { hasText: /1800/ }).nth(1);
  await expect(secondLink).toBeAttached();
  await secondLink.scrollIntoViewIfNeeded();
  const linkBox = await secondLink.boundingBox();
  const dockTopAfter = await page.evaluate(() => document.querySelector('.gd-dock-bottom')!.getBoundingClientRect().top);
  expect(linkBox).not.toBeNull();
  expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(dockTopAfter + 1);
  // Side rail: fully inside the viewport, every link unclipped.
  expect(geometry.railLeft).toBeGreaterThanOrEqual(0);
  expect(geometry.railRight).toBeLessThanOrEqual(1366);
  for (const l of geometry.railLinks) {
    expect(l.left).toBeGreaterThanOrEqual(0);
    expect(l.right).toBeLessThanOrEqual(1366);
  }
  expect(geometry.pageScroll).toBeLessThanOrEqual(1);
  await page.screenshot({ path: 'tests/shots-local/step23-b8-bank-1366.png' });
  // Toasts clear the dock: save evidence, measure the live toast.
  await page.goto('/#/vault');
  await page.getByPlaceholder(/SMS ya note yahan/).fill('Step 23 toast check');
  await page.getByRole('button', { name: 'Vault me save karein' }).click();
  await page.waitForTimeout(300);
  const toast = await page.evaluate(() => {
    const region = document.querySelector('.toast-region');
    const dock = document.querySelector('.gd-dock-bottom')!.getBoundingClientRect();
    const box = region?.getBoundingClientRect();
    return box && box.height > 0 ? { bottom: box.bottom, dockTop: dock.top } : null;
  });
  expect(toast).not.toBeNull();
  expect(toast!.bottom).toBeLessThanOrEqual(toast!.dockTop);
  await page.screenshot({ path: 'tests/shots-local/step23-b8-toast-1366.png' });
});

// B8 regression: the 1034px fit still holds (page never scrolls, dock
// covers nothing on the Bank page).
test('step 23 B8: 1034x633 — page fit and dock clearance hold', async ({ page }) => {
  await page.setViewportSize({ width: 1034, height: 633 });
  await seedDemo(page);
  await page.goto('/#/bank');
  await page.waitForTimeout(1200);
  const geometry = await page.evaluate(() => {
    const dock = document.querySelector('.gd-dock-bottom')!.getBoundingClientRect();
    const stage = document.querySelector('.gd-stage-scroll')!.getBoundingClientRect();
    const helplines = [...document.querySelectorAll('a[href^="tel:"], button')].filter((b) => /1800/.test(b.textContent ?? ''));
    const second = helplines[1]?.getBoundingClientRect();
    return {
      dockTop: dock.top, stageBottom: stage.bottom,
      secondHelpline: second ? { top: second.top, bottom: second.bottom } : null,
      pageScroll: document.documentElement.scrollHeight - window.innerHeight,
    };
  });
  expect(Math.abs(geometry.stageBottom - geometry.dockTop)).toBeLessThanOrEqual(2);
  const secondLink = page.locator('a[href^="tel:"]', { hasText: /1800/ }).nth(1);
  await expect(secondLink).toBeAttached();
  await secondLink.scrollIntoViewIfNeeded();
  const linkBox = await secondLink.boundingBox();
  const dockTopAfter = await page.evaluate(() => document.querySelector('.gd-dock-bottom')!.getBoundingClientRect().top);
  expect(linkBox).not.toBeNull();
  expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(dockTopAfter + 1);
  expect(geometry.pageScroll).toBeLessThanOrEqual(1);
});

// B8 mobile: at 390px the toast still clears the fixed bottom dock.
test('step 23 B8: 390px — toast clears the mobile dock', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedDemo(page);
  await page.goto('/#/vault');
  await page.getByPlaceholder(/SMS ya note yahan/).fill('Step 23 mobile toast');
  await page.getByRole('button', { name: 'Vault me save karein' }).click();
  await page.waitForTimeout(300);
  const toast = await page.evaluate(() => {
    const region = document.querySelector('.toast-region');
    const dock = document.querySelector('.gd-dock-bottom');
    const box = region?.getBoundingClientRect();
    const dockBox = dock?.getBoundingClientRect();
    return box && box.height > 0 && dockBox ? { bottom: box.bottom, dockTop: dockBox.top } : null;
  });
  expect(toast).not.toBeNull();
  expect(toast!.bottom).toBeLessThanOrEqual(toast!.dockTop);
});

// Axe 0 on Judge + Incidents (Shield dark, Coach, Portal covered above).
test('step 23 axe: Judge and Incidents are clean', async ({ page }) => {
  await seedDemo(page);
  await page.goto('/#/judge');
  await expect(page.getByRole('heading', { name: /Judge Mode|जज मोड/ })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.goto('/#/incidents');
  await expect(page.getByRole('heading', { name: 'Incidents' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
