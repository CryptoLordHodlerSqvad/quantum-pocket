import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function reachPredict(page, depth) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await expectStage(page, 'predict');
}

for (const depth of ['enthusiast', 'researcher']) {
  test(`axis prediction at ${depth}: I don't know is above the fold at 360×640`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachPredict(page, depth);

    const box = await page.locator('#predict-unknown').boundingBox();
    const scrollTop = await page.locator('#chapter').evaluate((el) => el.scrollTop);
    expect(scrollTop).toBe(0);
    expect(box.y + box.height).toBeLessThanOrEqual(632);
    await expect(page.locator('#predict-lock')).toBeVisible();
    expectNoConsoleErrors(errors);
  });
}
