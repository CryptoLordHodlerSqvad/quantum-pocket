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

async function centre(page, selector) {
  const box = await page.locator(selector).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function pointsOnLine(from, to, steps) {
  return Array.from({ length: steps }, (_, index) => {
    const t = (index + 1) / steps;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

async function press(page, from, holdMs, to) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  await page.waitForTimeout(holdMs);
  for (const point of pointsOnLine(from, to, 10)) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('bench hint follows a long-press pick over the stage and after a drop', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'held touch drag is dispatched through the Chromium CDP');
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavity = await centre(page, '[data-instrument="cavity"]');
  const release = await press(page, cavity, 450, await centre(page, '.bench-stage'));
  await expectHint(page, 'bench.hintPlace');
  await release();
  await expectHint(page, 'bench.hintPlace');

  const drop = await press(page, cavity, 450, await centre(page, '[data-slot="source"]'));
  await drop();
  await expectHint(page, 'bench.hint');
  expectNoConsoleErrors(errors);
});
