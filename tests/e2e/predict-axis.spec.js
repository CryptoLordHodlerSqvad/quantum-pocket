import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function reachPredict(page, depth) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await expectStage(page, 'predict');
}

test('researcher picks an axis value and sees the ghost curve through history', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page, 'researcher');

  await expect(page.locator('#predict-axis')).toBeVisible();
  await expect(page.locator('.chapter-choice')).toHaveCount(0);
  for (let i = 0; i < 8; i++) await page.tap('#predict-more');
  await expect(page.locator('#predict-range')).toHaveAttribute('aria-valuetext', /1[.,]40/);
  await expectNoAxeViolations(page);

  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  expect((await screen(page)).prediction).toBe(1.4);
  await expect(page.locator('polyline[data-curve="ghost"]')).toHaveCount(1);
  await expect(page.locator('.legend-ghost')).toHaveText(/1[.,]40/);

  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await expect(page.locator('polyline[data-curve="ghost"]')).toHaveCount(1);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect(page.locator('#chapter-your-prediction')).toHaveText(/1[.,]40/);
  expectNoConsoleErrors(errors);
});

test('enthusiast lowers the axis value and locks it', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page, 'enthusiast');

  await page.tap('#predict-less');
  await page.tap('#predict-less');
  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  expect((await screen(page)).prediction).toBe(0.8);
  expectNoConsoleErrors(errors);
});

test('researcher can answer "I don\'t know" with no ghost curve', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page, 'researcher');

  await page.tap('#predict-unknown');
  await expectStage(page, 'nature');
  expect((await screen(page)).prediction).toBe('unknown');
  await expect(page.locator('polyline[data-curve="ghost"]')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('explorer gets the choice list and no axis', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page, 'explorer');

  await expect(page.locator('.chapter-choice')).toHaveCount(3);
  await expect(page.locator('#predict-axis')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
