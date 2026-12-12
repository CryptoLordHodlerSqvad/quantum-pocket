import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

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
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');

  const before = await settledFrame(page);

  await setHidden(page, true);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('quantum-pocket.progress')));
  expect(saved.snapshot.stage).toBe('bench');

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
