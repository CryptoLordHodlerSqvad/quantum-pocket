import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, reachBench } from './helpers/game.js';

test('bench drawer: tapping an empty source place announces the instrument that fits', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavityName = await page
    .locator('[data-instrument="cavity"] .bench-tool-name')
    .textContent();
  await page.tap('[data-slot="source"]');
  await expect(page.locator('#bench-status')).toContainText(cavityName);
  expectNoConsoleErrors(errors);
});

test('bench drawer: a mounted instrument keeps its place and the bench does not move', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const actionBefore = await page.locator('#chapter-action').boundingBox();
  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');

  await expect(page.locator('.bench-tool-gap')).toHaveCount(0);
  await expect(page.locator('[data-instrument="cavity"].mounted')).toBeVisible();
  const actionAfter = await page.locator('#chapter-action').boundingBox();
  expect(Math.abs(actionAfter.y - actionBefore.y)).toBeLessThanOrEqual(1);

  const sourceHeight = (await page.locator('[data-slot="source"]').boundingBox()).height;
  const detectorHeight = (await page.locator('[data-slot="detector"]').boundingBox()).height;
  expect(Math.abs(sourceHeight - detectorHeight)).toBeLessThanOrEqual(1);
  expectNoConsoleErrors(errors);
});

test('bench drawer: tapping a mounted instrument takes it off the bench', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="cavity"]');

  const state = await screen(page);
  expect(state.bench.slots.source).toBeFalsy();
  await expect(page.locator('[data-instrument="cavity"]')).not.toHaveClass(/mounted/);
  expectNoConsoleErrors(errors);
});

test('bench drawer: the first-tap hint is visible under reduced motion', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavity = page.locator('[data-instrument="cavity"]');
  const boxBefore = await cavity.boundingBox();
  await page.tap('[data-slot="source"]');
  await expect(cavity).toHaveClass(/hint/);
  await expect(cavity).toHaveAttribute('aria-pressed', 'false');
  const style = await cavity.evaluate((node) => {
    const computed = getComputedStyle(node);
    return { outline: computed.outlineStyle, border: computed.borderTopWidth, animation: computed.animationName };
  });
  expect(style).toEqual({ outline: 'dashed', border: '2px', animation: 'none' });
  const boxAfter = await cavity.boundingBox();
  expect([boxAfter.width, boxAfter.height]).toEqual([boxBefore.width, boxBefore.height]);
  expectNoConsoleErrors(errors);
});
