import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function reachPredict(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await assembleBench(page);
}

test('predict: the question sits below the Back button', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page);

  const back = await page.locator('#chapter button', { hasText: /Back|Indietro/ }).first().boundingBox();
  const question = await page.locator('#chapter-stage p').first().boundingBox();
  expect(back.y + back.height + 16).toBeLessThanOrEqual(question.y);
  expectNoConsoleErrors(errors);
});

test('predict: each choice chart fills its card', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page);

  const widths = await page.locator('.chapter-choice .chart-thumb').evaluateAll((thumbs) =>
    thumbs.map((thumb) => {
      const choice = thumb.closest('.chapter-choice');
      const style = getComputedStyle(choice);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      return { width: thumb.getBoundingClientRect().width, available: choice.clientWidth - padding };
    }),
  );
  expect(widths.length).toBeGreaterThan(0);
  for (const { width, available } of widths) {
    expect(width).toBeGreaterThanOrEqual(0.9 * available);
  }
  expectNoConsoleErrors(errors);
});

test('predict: the explorer "I don\'t know" has a drawing as large as the other two (#235)', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachPredict(page);

  const unknown = page.locator('.chapter-choice[data-choice="unknown"] .chart-thumb');
  await expect(unknown.locator('.chart-curves path')).toHaveCount(1);
  const sizes = await page.locator('.chapter-choice .chart-thumb').evaluateAll((thumbs) =>
    thumbs.map((thumb) => {
      const { width, height } = thumb.getBoundingClientRect();
      return { width: Math.round(width), height: Math.round(height) };
    }),
  );
  expect(sizes).toHaveLength(3);
  expect(sizes[2]).toEqual(sizes[0]);
  expect(sizes[2]).toEqual(sizes[1]);
  expectNoConsoleErrors(errors);
});
