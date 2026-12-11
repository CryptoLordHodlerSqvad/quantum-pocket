import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

async function trackBackground(locator) {
  return locator.evaluate((element) => getComputedStyle(element).backgroundColor);
}

test('sound and motion are switches', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);
  await page.tap('#depth-label');

  for (const id of ['#sound-toggle', '#motion-toggle']) {
    const toggle = page.locator(id);
    await expect(toggle).toHaveAttribute('role', 'switch');
    await expect(toggle).not.toHaveAttribute('aria-pressed');
  }
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-checked', 'false');

  const label = page.locator('#sound-toggle .switch-label');
  const before = await label.textContent();
  await page.tap('#sound-toggle');
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-checked', 'false');
  await expect(label).toHaveText(before);

  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test.describe('the locked motion switch shows on', () => {
  test.use({ reducedMotion: 'reduce' });

  test('locked motion switch reads as on, like sound', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openChapter(page);
    await page.tap('#depth-label');

    const motion = page.locator('#motion-toggle');
    await expect(motion).toHaveAttribute('aria-checked', 'true');
    await expect(motion).toHaveAttribute('aria-disabled', 'true');
    expect(await motion.evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
    expect(await trackBackground(page.locator('#motion-toggle .switch-track'))).toBe(
      await trackBackground(page.locator('#sound-toggle .switch-track')),
    );
    expectNoConsoleErrors(errors);
  });
});
