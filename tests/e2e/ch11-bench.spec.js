import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter11 } from './helpers/ch11.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachEinsteinBench(page) {
  await openChapter11(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="einstein"] button:not(.term)');
  await expectStage(page, 'bench');
}

async function swapInto(page, placed, instrument, slot) {
  await page.tap(`[data-instrument="${placed}"]`);
  await page.tap(`[data-instrument="${instrument}"]`);
  await page.tap(`[data-slot="${slot}"]`);
}

test('the chapter 11 bench shows three ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachEinsteinBench(page);
  await chooseBenchView(page, '3d');
  const state = await screen(page);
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

test('the wrong instruments on the chapter 11 bench answer with their hint', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachEinsteinBench(page);
  await page.tap('[data-instrument="attenuated-lamp"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="mach-zehnder"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="two-counters"]');
  await page.tap('[data-slot="detector"]');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch11.hint.lamp');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch11.hint.lamp', 'explorer', {}),
  );

  await swapInto(page, 'attenuated-lamp', 'cascade', 'source');
  await swapInto(page, 'two-counters', 'plate', 'detector');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch11.hint.plate');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch11.hint.plate', 'explorer', {}),
  );

  await swapInto(page, 'plate', 'two-counters', 'detector');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});
