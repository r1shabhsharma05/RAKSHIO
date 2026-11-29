import { test, expect, type Page } from '@playwright/test';

// Step 26: fresh README screenshots — seeded demo incident, English UI,
// dark theme, 1366px. Overwrites the three 27 Nov shots (panic / incident /
// actions) and adds shield / vault / judge / guide / proof / care.
// Local captures only — these PNGs are binary and never go through
// push-files; they are uploaded via the GitHub web UI afterwards.
test.use({ viewport: { width: 1366, height: 844 }, colorScheme: 'dark' });

async function settle(page: Page) {
  await page.waitForTimeout(800); // GSAP entrance settles (~320ms)
}

test('step 26: capture fresh readme screenshots', async ({ page }) => {
  // Seed the demo incident (Hinglish default, same flow as step21.spec).
  await page.goto('/#/report');
  await page.getByRole('button', { name: /Demo data bharo/ }).click();
  await expect(page.getByRole('heading', { name: 'Kya ye sahi hai?' })).toBeVisible({ timeout: 8000 });
  const yes = page.getByRole('button', { name: 'Haan, sahi hai' });
  for (let i = 0; i < 4; i++) await yes.nth(0).click();
  await page.getByRole('button', { name: 'Ye sahi hai — aage badhein' }).click();
  await expect(page.getByRole('heading', { name: 'Aapka incident card' })).toBeVisible();

  // English UI for the screenshots.
  await page.getByLabel('Language').selectOption('en');
  await expect(page.getByRole('heading', { name: 'Your incident card' })).toBeVisible();
  await settle(page);
  await page.screenshot({ path: 'tests/shots/incident.png' });

  // Home / panic screen — incident card + Golden Hour Clock + Quick Actions.
  await page.goto('/#/');
  await expect(page.getByText(/Golden Hour/i).first()).toBeVisible();
  await settle(page);
  await page.screenshot({ path: 'tests/shots/panic.png' });

  // Action plan.
  await page.goto('/#/actions');
  await expect(page.getByRole('heading', { name: /Action Plan/i })).toBeVisible();
  await settle(page);
  await page.screenshot({ path: 'tests/shots/actions.png' });

  // Shield — danger example, rules verdict + model score.
  await page.goto('/#/shield');
  await page.getByRole('button', { name: 'Danger example' }).click();
  await page.getByRole('button', { name: /Check a Message/ }).click();
  await expect(page.locator('.shield-danger')).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(5000); // TF.js model lazy-loads on check
  await settle(page);
  await page.screenshot({ path: 'tests/shots/shield.png' });

  // Vault — one real evidence entry, hash chain visible.
  await page.goto('/#/vault');
  await page.locator('#ev-text').fill('SBI debit SMS — ₹20,000 debited via UPI, UTR 432109876543');
  await page.locator('#ev-label').fill('SBI debit SMS');
  await page.getByRole('button', { name: 'Save to Vault' }).click();
  await expect(page.getByText('SBI debit SMS').first()).toBeVisible({ timeout: 8000 });
  // Dismiss the "Evidence saved" toast — it persists across navigation
  // and would overlay the vault / judge / guide / proof shots.
  await page.getByLabel('Dismiss notification').click();
  await settle(page);
  await page.screenshot({ path: 'tests/shots/vault.png' });

  // Judge Mode — tour + impact dashboard + 60-second demo.
  await page.goto('/#/judge');
  await expect(page.getByText(/Impact/i).first()).toBeVisible({ timeout: 8000 });
  // The impact dashboard + 60-second demo sit below the fold — scroll
  // the stage so the shot shows them, not just the tour.
  await page.getByRole('heading', { name: 'Impact — what changed on this device' }).scrollIntoViewIfNeeded();
  await settle(page);
  await page.screenshot({ path: 'tests/shots/judge.png' });

  // Situation Guide list.
  await page.goto('/#/guide');
  await expect(page.locator('input[type="search"], input[placeholder]').first()).toBeVisible({ timeout: 8000 });
  await settle(page);
  await page.screenshot({ path: 'tests/shots/guide.png' });

  // Proof Pack — PDF + ZIP + root hash.
  await page.goto('/#/proof');
  await expect(page.getByText(/Root hash|root hash/i).first()).toBeVisible({ timeout: 8000 });
  await settle(page);
  await page.screenshot({ path: 'tests/shots/proof.png' });

  // Care Circle — consent, test number, SOS card + QR.
  await page.goto('/#/care');
  await page.locator('.caregiver-toggle input').check();
  await page.locator('#care-number').fill('9876543210');
  await expect(page.locator('img.qr-img')).toBeVisible({ timeout: 8000 });
  await settle(page);
  await page.screenshot({ path: 'tests/shots/care.png' });
});
