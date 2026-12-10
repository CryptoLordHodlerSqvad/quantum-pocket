import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function reachPredict(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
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
