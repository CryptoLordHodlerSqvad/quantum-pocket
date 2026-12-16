import { test, expect } from './helpers/cards-test.js';
import { waitForGame } from './helpers/journey.js';
import { expectStage } from './helpers/game.js';

test('hypothesis thumbnails draw each law as a smooth curve, not a few corners', async ({ page }) => {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  const counts = await page.locator('.chapter-card .chart-thumb polyline').evaluateAll((lines) =>
    lines.map((line) => line.points.numberOfItems),
  );
  expect(counts.length).toBeGreaterThan(0);
  for (const count of counts) expect(count).toBeGreaterThanOrEqual(32);
});
