import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

test.use({ reducedMotion: 'no-preference' });

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

test('the motion switch follows the phone while the sheet is open', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#depth-label');

  const toggle = page.locator('#motion-toggle');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(toggle).not.toHaveAttribute('aria-disabled');
  await expect(page.locator('#motion-note')).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(toggle).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#motion-note')).toBeVisible();
  await expect(page.locator('#depth-panel')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await expect(toggle).not.toHaveAttribute('aria-disabled');
  await expect(page.locator('#motion-note')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-motion');
  expectNoConsoleErrors(errors);
});
