import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import {
  assembleBellBench,
  expectedTextInPage,
  openChapter10,
  playFromPrediction,
} from './helpers/ch10.js';
import { expectNoConsoleErrors, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

async function reachLocalBench(page) {
  await openChapter10(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="local"] button:not(.term)');
  await expectStage(page, 'bench');
}

async function swapInto(page, placed, instrument, slot) {
  await page.tap(`[data-instrument="${placed}"]`);
  await page.tap(`[data-instrument="${instrument}"]`);
  await page.tap(`[data-slot="${slot}"]`);
}

async function expectHint(page, key) {
  await page.tap('#chapter-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.hint).toBe(key);
  await expect(page.locator('.bench-hint')).toHaveText(await expectedTextInPage(page, key, 'explorer', {}));
}

test('the chapter 10 bench shows three ghost places and stays within its budget', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachLocalBench(page);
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

test('the wrong instruments on the chapter 10 bench answer with their hint', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachLocalBench(page);
  await page.tap('[data-instrument="incandescent-lamp"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="two-channel-polarizers"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="photomultipliers"]');
  await page.tap('[data-slot="detector"]');
  await expectHint(page, 'ch10.hint.lamp');

  await swapInto(page, 'incandescent-lamp', 'calcium-cascade', 'source');
  await swapInto(page, 'two-channel-polarizers', 'half-silvered-mirror', 'sample');
  await expectHint(page, 'ch10.hint.mirror');

  await swapInto(page, 'half-silvered-mirror', 'two-channel-polarizers', 'sample');
  await swapInto(page, 'photomultipliers', 'photographic-plate', 'detector');
  await expectHint(page, 'ch10.hint.plate');

  await swapInto(page, 'photographic-plate', 'photomultipliers', 'detector');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});

test('without WebGL the chapter 10 bench still runs to the verdict', async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      if (/webgl/.test(type)) return null;
      return original.call(this, type, ...rest);
    };
  });
  const errors = trackConsoleErrors(page);

  await openChapter10(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="local"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBellBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expect((await screen(page)).render).toBeNull();

  await playFromPrediction(page, 'explorer', 'below');
  expect((await screen(page)).verdict.holds).toBe(false);

  const remaining = errors.filter((text) => !text.includes('Error creating WebGL context'));
  expect(remaining).toEqual([]);
});
