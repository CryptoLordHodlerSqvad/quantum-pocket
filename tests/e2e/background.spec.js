import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

async function setHidden(page, hidden) {
  await page.evaluate((isHidden) => {
    if (isHidden) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    } else {
      delete document.hidden;
      delete document.visibilityState;
    }
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

test('the game saves in the background, draws nothing hidden and redraws on return', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');

  const before = await settledFrame(page);

  await page.evaluate(() => localStorage.removeItem('quantum-pocket.progress'));
  await setHidden(page, true);
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem('quantum-pocket.progress') ?? 'null')?.snapshot?.stage),
    )
    .toBe('bench');

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  await page.waitForTimeout(500);
  expect((await screen(page)).render.frame).toBe(before);

  await setHidden(page, false);
  await expect.poll(async () => (await screen(page)).render.frame).toBeGreaterThan(before);
  const after = await screen(page);
  expect(after.stage).toBe('bench');
  expect(after.bench.slots.source).toBe('cavity');
  expectNoConsoleErrors(errors);
});
