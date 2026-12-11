import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function reachBench(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
}

async function expectHint(page, key) {
  await expect.poll(async () => (await screen(page)).bench.hint).toBe(key);
  await expect(page.locator('.bench-hint')).toHaveText(/\S/);
}

test('bench hint follows the player from picking to ready', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await expectHint(page, 'bench.hint');

  await page.tap('[data-instrument="cavity"]');
  await expectHint(page, 'bench.hintPlace');

  await page.tap('[data-slot="source"]');
  await expectHint(page, 'bench.hintDrag');

  await page.tap('[data-slot="source"]');
  await expectHint(page, 'bench.hintRemoved');

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="detector"]');
  await expectHint(page, 'bench.hintReady');
  expectNoConsoleErrors(errors);
});
