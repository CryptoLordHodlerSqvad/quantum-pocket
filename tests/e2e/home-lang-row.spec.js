import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, locale: 'en-US' });

test('home: the language button stays on the title row at 360 px', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));

  const header = await page.locator('#home-header').boundingBox();
  const toggle = await page.locator('#lang-toggle').boundingBox();
  const title = await page.locator('.home-title').boundingBox();
  expect(header.height).toBeLessThanOrEqual(48);
  expect(toggle.y).toBeLessThan(title.y + title.height);
  expect(toggle.height).toBeGreaterThanOrEqual(44);
  expectNoConsoleErrors(errors);
});
