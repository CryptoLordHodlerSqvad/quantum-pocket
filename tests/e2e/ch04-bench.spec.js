import { test, expect } from './helpers/cards-test.js';
import { assembleHydrogenBench, expectedTextInPage, openChapter4 } from './helpers/ch04.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachClassicalBench(page) {
  await openChapter4(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="classical"] button:not(.term)');
  await expectStage(page, 'bench');
  await chooseBenchView(page, '3d');
}

test('the chapter 4 bench shows three ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachClassicalBench(page);
  const state = await screen(page);
  expect(state.bench.scene.shown).toBe(true);
  expect(state.bench.scene.places).toEqual({ source: 'ghost', sample: 'ghost', detector: 'ghost' });

  const still = await settledFrame(page);
  const { render } = await screen(page);
  expect(render.calls).toBeGreaterThanOrEqual(1);
  expect(render.calls).toBeLessThanOrEqual(24);
  expect(render.triangles).toBeLessThanOrEqual(5000);

  await page.waitForTimeout(1000);
  expect((await screen(page)).render.frame).toBe(still);
  expectNoConsoleErrors(errors);
});

test('a lamp or a lens answers with its hint and the bench stays', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachClassicalBench(page);
  await page.tap('[data-instrument="incandescent-lamp"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="grating"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="photographic-plate"]');
  await page.tap('[data-slot="detector"]');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch04.hint.lamp');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch04.hint.lamp', 'explorer', {}),
  );

  await page.tap('[data-instrument="incandescent-lamp"]');
  await page.tap('[data-instrument="hydrogen-tube"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="grating"]');
  await page.tap('[data-instrument="simple-lens"]');
  await page.tap('[data-slot="sample"]');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch04.hint.lens');

  await page.tap('[data-instrument="simple-lens"]');
  await page.tap('[data-instrument="grating"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});

test('leaving the chapter 4 bench frees its geometries', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachClassicalBench(page);
  await expect.poll(async () => (await screen(page)).render.geometries).toBeGreaterThan(0);
  await assembleHydrogenBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');

  const state = await screen(page);
  expect(state.bench.scene.shown).toBe(false);
  await expect(page.locator('#app > #scene')).toHaveCount(1);
  await expect(page.locator('.bench-stage #scene')).toHaveCount(0);
  await expect.poll(async () => (await screen(page)).render.geometries).toBe(0);
  expectNoConsoleErrors(errors);
});
