import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const INSET_PX = 2;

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

function centre(rect) {
  return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function overlapPoint(a, b) {
  const left = Math.max(a.left, b.left);
  const right = Math.min(a.right, b.right);
  const top = Math.max(a.top, b.top);
  const bottom = Math.min(a.bottom, b.bottom);
  if (
    left > right ||
    top > bottom ||
    right - left < 2 * INSET_PX ||
    bottom - top < 2 * INSET_PX
  ) {
    throw new Error(`tap rects do not overlap: ${JSON.stringify({ a, b })}`);
  }
  const c = centre(a);
  return {
    x: Math.min(Math.max(c.x, left + INSET_PX), right - INSET_PX),
    y: Math.min(Math.max(c.y, top + INSET_PX), bottom - INSET_PX),
  };
}

test('bench tap in the overlap: a lit thermopile takes the detector even when the source centre is nearer', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="thermopile"]');
  const { taps } = (await screen(page)).bench.scene;
  const p = overlapPoint(taps.source, taps.detector);
  expect(distance(p, centre(taps.source))).toBeLessThan(distance(p, centre(taps.detector)));

  await page.touchscreen.tap(p.x, p.y);
  await expect
    .poll(async () => (await screen(page)).bench.slots.detector)
    .toBe('thermopile');
  expect((await screen(page)).bench.slots.source).toBeUndefined();
  expectNoConsoleErrors(errors);
});

test('bench tap in the overlap with nothing picked: the source wins and shows its hint', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const { taps } = (await screen(page)).bench.scene;
  const p = overlapPoint(taps.source, taps.detector);
  await page.touchscreen.tap(p.x, p.y);
  await expect(page.locator('[data-instrument="cavity"]')).toHaveClass(/\bhint\b/);

  const state = await screen(page);
  expect(state.bench.slots).toEqual({});
  expect(state.bench.selected).toBeNull();
  expectNoConsoleErrors(errors);
});
