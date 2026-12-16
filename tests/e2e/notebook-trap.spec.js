import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function openNotebook(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
}

test('Shift+Tab from a selected later tab stays inside the notebook', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNotebook(page);

  await page.tap('#notebook-tab-1');
  await page.locator('#notebook-tab-1').focus();
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-close');
  await page.keyboard.press('Tab');
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-tab-1');
  expectNoConsoleErrors(errors);
});
