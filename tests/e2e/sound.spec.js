import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

test('the sound switch in the depth panel persists after reload', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
  });
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await expectStage(page, 'nature');
  await page.evaluate(() => window.__game.advanceTime(20000));
  await expectStage(page, 'verdict');

  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await page.tap('#sound-toggle');
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-checked', 'false');

  await page.reload();
  await openChapter(page);
  await page.tap('#depth-label');
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-checked', 'false');
  expectNoConsoleErrors(errors);
});
