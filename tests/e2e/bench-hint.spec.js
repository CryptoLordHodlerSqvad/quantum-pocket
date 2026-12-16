import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, reachBench } from './helpers/game.js';
import { chooseBenchView } from './helpers/schematic.js';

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
  await chooseBenchView(page, '3d');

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
