import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import { predict, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectStage } from './helpers/game.js';

async function expectInside(page) {
  const outside = await page.evaluate(() => {
    const chapter = document.querySelector('#chapter');
    const edge = chapter.getBoundingClientRect().right;
    const selector = 'button, a, p, h1, h2, h3, span, label, li';
    return [...chapter.querySelectorAll(selector)]
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) => !element.closest('svg, .visually-hidden'))
      .filter((element) => element.getBoundingClientRect().width > 1)
      .filter((element) => element.getBoundingClientRect().right > edge + 1)
      .map((element) => element.outerHTML.slice(0, 80));
  });
  expect(outside).toEqual([]);
}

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
    await expectInside(page);
    await page.tap('[data-depth="researcher"]');
    await expectInside(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expectInside(page);

    await page.tap('.chapter-card[data-hypothesis="planck"] button');
    await expectStage(page, 'bench');
    await expectInside(page);

    await assembleBench(page);
    await expectStage(page, 'predict');
    await expectInside(page);
    await expectPredictLabelsApart(page);

    await predict(page, 'researcher', 'line');
    await expectStage(page, 'nature');
    await advance(page, 20000);
    await expectStage(page, 'verdict');
    await expectInside(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    await expectInside(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expectInside(page);

    expectNoConsoleErrors(errors);
  });
}
