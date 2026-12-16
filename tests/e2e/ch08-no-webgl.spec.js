import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectedTextInPage, openChapter8, playToVerdict } from './helpers/ch08.js';
import { expectStage, screen } from './helpers/game.js';
import { trackConsoleErrors } from './helpers/page-checks.js';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
      if (/webgl/.test(type)) return null;
      return original.call(this, type, ...rest);
    };
  });
});

test('no WebGL: chapter 8 explore shows a readable line and no measurement count', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter8(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'dots', 'dots');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');

  const note = page.locator('#ch08-no-cloud');
  await expect(note).toBeVisible();
  await expect(note).toHaveText(await expectedTextInPage(page, 'ch08.explore.noCloud', 'explorer'));
  await expect(page.locator('#explore-slice')).toHaveCount(0);
  await expect(page.locator('#ch08-points')).toBeHidden();
  const box = await page.locator('#explore-box').boundingBox();
  expect(box.height).toBeLessThan(120);

  await page.tap('#explore-n-more');
  const { explore } = await screen(page);
  expect(explore).toMatchObject({ n: 2, points: 0, cloud: null });
  expect(explore.challenges).toContain('empty-shell');

  await expectNoAxeViolations(page);
  const remaining = errors.filter((text) => !text.includes('Error creating WebGL context'));
  expect(remaining).toEqual([]);
});
