import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter7 } from './helpers/ch07.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachTransparentBench(page) {
  await openChapter7(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="transparent"] button:not(.term)');
  await expectStage(page, 'bench');
  await chooseBenchView(page, '3d');
}

async function swapInto(page, placed, instrument, slot) {
  await page.tap(`[data-instrument="${placed}"]`);
  await page.tap(`[data-instrument="${instrument}"]`);
  await page.tap(`[data-slot="${slot}"]`);
}

test('the chapter 7 bench shows three ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachTransparentBench(page);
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

test('the wrong instruments on the chapter 7 bench answer with their hint', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachTransparentBench(page);
  await page.tap('[data-instrument="electron-gun"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="polycrystal"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="faraday-collector"]');
  await page.tap('[data-slot="detector"]');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch07.hint.polycrystal');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch07.hint.polycrystal', 'explorer', {}),
  );

  await swapInto(page, 'polycrystal', 'nickel-crystal', 'sample');
  await swapInto(page, 'faraday-collector', 'fluorescent-screen', 'detector');

  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe('ch07.hint.screen');
  await expect(page.locator('.bench-hint')).toHaveText(
    await expectedTextInPage(page, 'ch07.hint.screen', 'explorer', {}),
  );

  await swapInto(page, 'fluorescent-screen', 'faraday-collector', 'detector');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});
