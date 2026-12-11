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

async function settledFrame(page) {
  let previous = (await screen(page)).render.frame;
  for (;;) {
    await page.waitForTimeout(300);
    const next = (await screen(page)).render.frame;
    if (next === previous) return next;
    previous = next;
  }
}

async function chapterScrollTop(page) {
  return page.evaluate(() => document.querySelector('#chapter').scrollTop);
}

test('bench scene: the 3D bench shows ghost places and stays within its budget', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const state = await screen(page);
  expect(state.bench.scene.shown).toBe(true);
  expect(state.bench.scene.places).toEqual({ source: 'ghost', detector: 'ghost' });
  await expect(page.locator('.bench-stage #scene')).toHaveCount(1);
  const canvas = await page.locator('.bench-stage #scene').boundingBox();
  expect(canvas.height).toBeGreaterThanOrEqual(140);

  await settledFrame(page);
  const { render } = await screen(page);
  expect(render.calls).toBeGreaterThanOrEqual(1);
  expect(render.calls).toBeLessThanOrEqual(24);
  expect(render.triangles).toBeLessThanOrEqual(5000);
  expectNoConsoleErrors(errors);
});

test('bench scene: mounting an instrument keeps the rail and the stage in place', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const railBefore = await page.locator('#bench-rail').boundingBox();
  const stageBefore = await page.locator('.bench-stage').boundingBox();
  const scrollBefore = await chapterScrollTop(page);
  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');

  await expect.poll(async () => (await screen(page)).bench.scene.places.source).toBe('mounted');
  expect((await screen(page)).bench.scene.places.detector).toBe('ghost');
  const railAfter = await page.locator('#bench-rail').boundingBox();
  const stageAfter = await page.locator('.bench-stage').boundingBox();
  const scrollAfter = await chapterScrollTop(page);
  expect(
    Math.abs(railAfter.y + scrollAfter - (railBefore.y + scrollBefore)),
  ).toBeLessThanOrEqual(1);
  expect(Math.abs(railAfter.height - railBefore.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(stageAfter.y + scrollAfter - (stageBefore.y + scrollBefore))).toBeLessThanOrEqual(
    1,
  );
  expect(Math.abs(stageAfter.height - stageBefore.height)).toBeLessThanOrEqual(1);
  expectNoConsoleErrors(errors);
});

test('bench scene: a still bench does not redraw until an instrument is mounted', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const still = await settledFrame(page);
  await page.waitForTimeout(1000);
  expect((await screen(page)).render.frame).toBe(still);

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await expect.poll(async () => (await screen(page)).render.frame).toBeGreaterThan(still);
  expectNoConsoleErrors(errors);
});

test('bench scene: leaving the bench frees its geometries and restores the main scene', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await expect.poll(async () => (await screen(page)).render.geometries).toBeGreaterThan(0);
  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');

  const state = await screen(page);
  expect(state.bench.scene.shown).toBe(false);
  await expect(page.locator('#app > #scene')).toHaveCount(1);
  await expect(page.locator('.bench-stage #scene')).toHaveCount(0);
  await expect.poll(async () => (await screen(page)).render.geometries).toBe(0);
  expectNoConsoleErrors(errors);
});

test('bench scene: a mounted instrument is still mounted after a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.reload();
  await page.tap('#chapter-entry');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.scene.places.source).toBe('mounted');
  expectNoConsoleErrors(errors);
});
