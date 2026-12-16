import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { expectedTextInPage, openChapter6 } from './helpers/ch06.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachBench(page) {
  await openChapter6(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="thomson"] button:not(.term)');
  await expectStage(page, 'bench');
  await chooseBenchView(page, '3d');
}

test('the chapter 6 bench shows three ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachBench(page);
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

test('the wrong instruments answer with their hints, and the right ones reach predict', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachBench(page);
  await page.tap('[data-instrument="sodium-lamp"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="graphite-block"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="calcite-spectrometer"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch06.hint.sodium');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch06.hint.sodium', 'explorer', {}),
  );

  await page.tap('[data-instrument="sodium-lamp"]');
  await page.tap('[data-instrument="molybdenum-tube"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="calcite-spectrometer"]');
  await page.tap('[data-instrument="glass-prism"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch06.hint.prism');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch06.hint.prism', 'explorer', {}),
  );

  await page.tap('[data-instrument="glass-prism"]');
  await page.tap('[data-instrument="calcite-spectrometer"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});
