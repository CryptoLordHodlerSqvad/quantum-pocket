import { test, expect } from './helpers/cards-test.js';
import { trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      if (/webgl/.test(type)) return null;
      return original.call(this, type, ...rest);
    };
  });
});

test('no WebGL: the game starts and the chapter works without the lab', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await expect(page.locator('#chapter-entry')).toBeVisible();
  await expect(page.locator('#lab-entry')).toHaveCount(0);
  await expect(page.locator('#main-action')).toBeVisible();
  expect((await screen(page)).render).toBeNull();

  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');

  const remaining = errors.filter((text) => !text.includes('Error creating WebGL context'));
  expect(remaining).toEqual([]);
});
