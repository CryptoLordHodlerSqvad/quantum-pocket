import { test, expect } from './helpers/cards-test.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, reachBench } from './helpers/game.js';

test('bench: the chapter action waits for the cavity, the source, the thermopile and the detector', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await expect(page.locator('#chapter-action')).toBeVisible();
  await expect(page.locator('#chapter-action')).toBeDisabled();

  await page.tap('[data-slot="source"]');
  await expect(page.locator('[data-instrument="cavity"]')).toHaveClass(/hint/);

  await page.tap('[data-instrument="cavity"]');
  await expect(page.locator('[data-instrument="cavity"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-slot="source"]')).toHaveClass(/lit/);
  await expect(page.locator('[data-slot="detector"]')).toHaveClass(/disabled/);

  await page.tap('[data-slot="source"]');
  let state = await screen(page);
  expect(state.bench.slots.source).toBe('cavity');
  await expect(page.locator('[data-instrument="cavity"].mounted')).toHaveCount(1);
  await expect(page.locator('#bench-status')).not.toBeEmpty();

  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="detector"]');
  state = await screen(page);
  expect(state.bench.ready).toBe(true);
  await expect(page.locator('#chapter-action')).toBeEnabled();
  await expectTargetsAtLeast(page);

  await page.reload();
  await page.tap('#chapter-entry');
  await expectStage(page, 'bench');
  const resumed = await screen(page);
  expect(resumed.bench.slots).toEqual(state.bench.slots);

  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  expectNoConsoleErrors(errors);
});

test('bench: tapping a mounted source slot returns the cavity to the drawer', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await expect(page.locator('[data-instrument="cavity"].mounted')).toHaveCount(1);

  await page.tap('[data-slot="source"]');
  await expect(page.locator('[data-instrument="cavity"]')).toHaveCount(1);
  const state = await screen(page);
  expect(state.bench.slots.source).toBeFalsy();
  expectNoConsoleErrors(errors);
});
