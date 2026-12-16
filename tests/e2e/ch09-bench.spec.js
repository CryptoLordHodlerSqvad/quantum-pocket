import { test, expect } from './helpers/cards-test.js';
import { assembleChamberBench, expectedTextInPage, openChapter9 } from './helpers/ch09.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachChamberBench(page) {
  await openChapter9(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="positive"] button:not(.term)');
  await expectStage(page, 'bench');
  await chooseBenchView(page, '3d');
}

async function swapInto(page, placed, instrument, slot) {
  await page.tap(`[data-instrument="${placed}"]`);
  await page.tap(`[data-instrument="${instrument}"]`);
  await page.tap(`[data-slot="${slot}"]`);
}

test('the chapter 9 bench shows four ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChamberBench(page);
  const state = await screen(page);
  expect(state.bench.scene.places).toEqual({
    source: 'ghost',
    sample: 'ghost',
    detector: 'ghost',
    accessory: 'ghost',
  });

  const still = await settledFrame(page);
  const { render } = await screen(page);
  expect(render.calls).toBeGreaterThanOrEqual(1);
  expect(render.calls).toBeLessThanOrEqual(24);
  expect(render.triangles).toBeLessThanOrEqual(5000);

  await page.waitForTimeout(1000);
  expect((await screen(page)).render.frame).toBe(still);
  expectNoConsoleErrors(errors);
});

test('leaving the chapter 9 bench frees its geometries', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChamberBench(page);
  await expect.poll(async () => (await screen(page)).render.geometries).toBeGreaterThan(0);
  await assembleChamberBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');

  const state = await screen(page);
  expect(state.bench.scene.shown).toBe(false);
  await expect(page.locator('#app > #scene')).toHaveCount(1);
  await expect(page.locator('.bench-stage #scene')).toHaveCount(0);
  await expect.poll(async () => (await screen(page)).render.geometries).toBe(0);
  expectNoConsoleErrors(errors);
});

test('the wrong detectors on the chapter 9 bench answer with their hint', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChamberBench(page);
  await page.tap('[data-instrument="cosmic-rays"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="lead-plate"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="zinc-sulphide-screen"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('[data-instrument="electromagnet"]');
  await page.tap('[data-slot="accessory"]');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch09.hint.zincScreen');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch09.hint.zincScreen', 'explorer', {}),
  );

  await swapInto(page, 'zinc-sulphide-screen', 'counter-alone', 'detector');
  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch09.hint.counter');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch09.hint.counter', 'explorer', {}),
  );

  await swapInto(page, 'counter-alone', 'cloud-chamber', 'detector');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});
