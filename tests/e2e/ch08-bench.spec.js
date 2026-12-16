import { test, expect } from './helpers/cards-test.js';
import { assembleOrbitalBench, expectedTextInPage, openChapter8 } from './helpers/ch08.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachRingBench(page) {
  await openChapter8(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="ring"] button:not(.term)');
  await expectStage(page, 'bench');
  await chooseBenchView(page, '3d');
}

test('the chapter 8 bench shows two ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachRingBench(page);
  const state = await screen(page);
  expect(state.bench.scene.places).toEqual({ source: 'ghost', detector: 'ghost' });

  const still = await settledFrame(page);
  const { render } = await screen(page);
  expect(render.calls).toBeGreaterThanOrEqual(1);
  expect(render.calls).toBeLessThanOrEqual(24);
  expect(render.triangles).toBeLessThanOrEqual(5000);

  await page.waitForTimeout(1000);
  expect((await screen(page)).render.frame).toBe(still);
  expectNoConsoleErrors(errors);
});

test('the wrong instruments answer with their hints, and the right ones reach predict', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachRingBench(page);
  await page.tap('[data-instrument="one-atom"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="position-detector"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch08.hint.oneAtom');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch08.hint.oneAtom', 'explorer', {}),
  );

  await page.tap('[data-instrument="many-atoms"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="tracking-camera"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch08.hint.trackingCamera');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch08.hint.trackingCamera', 'explorer', {}),
  );

  await page.tap('[data-instrument="position-detector"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});

test('leaving the chapter 8 bench frees its geometries', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachRingBench(page);
  await expect.poll(async () => (await screen(page)).render.geometries).toBeGreaterThan(0);
  await assembleOrbitalBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');

  const state = await screen(page);
  expect(state.bench.scene.shown).toBe(false);
  await expect(page.locator('#app > #scene')).toHaveCount(1);
  await expect(page.locator('.bench-stage #scene')).toHaveCount(0);
  await expect.poll(async () => (await screen(page)).render.geometries).toBe(0);
  expectNoConsoleErrors(errors);
});
