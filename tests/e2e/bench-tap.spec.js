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

async function tapCentre(page, rect) {
  await page.touchscreen.tap((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
}

function contains(rect, x, y) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

test('bench tap: picking the cavity lights the source place and leaves the detector ghost', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await expect
    .poll(async () => (await screen(page)).bench.scene.places)
    .toEqual({ source: 'lit', detector: 'ghost' });
  expectNoConsoleErrors(errors);
});

test('bench tap: each 3D place is at least 48 px wide and 48 px tall', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const { taps } = (await screen(page)).bench.scene;
  for (const place of ['source', 'detector']) {
    expect(taps[place].right - taps[place].left).toBeGreaterThanOrEqual(48);
    expect(taps[place].bottom - taps[place].top).toBeGreaterThanOrEqual(48);
  }
  expectNoConsoleErrors(errors);
});

test('bench tap: tapping the source place mounts the picked cavity and a second tap takes it out', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  const { taps } = (await screen(page)).bench.scene;
  await tapCentre(page, taps.source);
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  let state = await screen(page);
  expect(state.bench.selected).toBeNull();
  expect(state.bench.scene.places.source).toBe('mounted');

  await tapCentre(page, taps.source);
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBeUndefined();
  state = await screen(page);
  expect(state.bench.scene.places.source).toBe('ghost');
  expectNoConsoleErrors(errors);
});

test('bench tap: mounting both instruments with 3D taps makes the bench ready and shows the names', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await tapCentre(page, (await screen(page)).bench.scene.taps.source);
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');

  await page.tap('[data-instrument="thermopile"]');
  await tapCentre(page, (await screen(page)).bench.scene.taps.detector);
  await expect.poll(async () => (await screen(page)).bench.ready).toBe(true);

  await expect(page.locator('[data-slot="source"] .bench-slot-name')).toHaveText(/\S/);
  await expect(page.locator('[data-slot="detector"] .bench-slot-name')).toHaveText(/\S/);
  expectNoConsoleErrors(errors);
});

test('bench tap: a tap on the stage corner outside the places changes nothing', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  const before = (await screen(page)).bench;
  const box = await page.locator('.bench-stage').boundingBox();
  const x = box.x + 4;
  const y = box.y + 4;
  for (const rect of Object.values(before.scene.taps)) {
    expect(contains(rect, x, y)).toBe(false);
  }

  await page.touchscreen.tap(x, y);
  const after = (await screen(page)).bench;
  expect(after.slots).toEqual(before.slots);
  expect(after.selected).toEqual(before.selected);
  expectNoConsoleErrors(errors);
});

test('bench tap: a touch drag that starts on the source place does not mount the cavity', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'touch drag is dispatched through the Chromium CDP');
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  const { taps } = (await screen(page)).bench.scene;
  const x = (taps.source.left + taps.source.right) / 2;
  const startY = (taps.source.top + taps.source.bottom) / 2;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y: startY }],
  });
  for (let step = 1; step <= 10; step += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: startY - step * 10 }],
    });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

  const state = await screen(page);
  expect(state.bench.slots.source).toBeUndefined();
  expect(state.bench.selected).toBe('cavity');
  expectNoConsoleErrors(errors);
});
