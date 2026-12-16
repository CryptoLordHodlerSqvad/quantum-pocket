import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import { predict, waitForGame } from './helpers/journey.js';
import {
  expectInsideChapter,
  expectNoConsoleErrors,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectStage } from './helpers/game.js';

async function expectPredictLabelsApart(page) {
  const [first, second] = await page.locator('.predict-bar-label').evaluateAll((elements) =>
    elements.map((element) => {
      const { x, width } = element.getBoundingClientRect();
      return { x, width };
    }),
  );
  expect(first.x + first.width).toBeLessThanOrEqual(second.x);
}

for (const width of [360, 320]) {
  test(`chapter stages fit with text at 200% at ${width} px`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);

    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.setViewportSize({ width, height: 640 });
    await setTextScale(page, 2);

    await page.tap('#chapter-entry');
    await expectStage(page, 'read');
    await expectInsideChapter(page);
    await page.tap('[data-depth="researcher"]');
    await expectInsideChapter(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expectInsideChapter(page);

    await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
    await expectStage(page, 'bench');
    await expectInsideChapter(page);

    await assembleBench(page);
    await expectStage(page, 'predict');
    await expectInsideChapter(page);
    await expectPredictLabelsApart(page);

    await predict(page, 'researcher', 'line');
    await expectStage(page, 'nature');
    await advance(page, 20000);
    await expectStage(page, 'verdict');
    await expectInsideChapter(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    await expectInsideChapter(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expectInsideChapter(page);

    expectNoConsoleErrors(errors);
  });
}
