import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { openChapter11, playToVerdict } from './helpers/ch11.js';
import { setRange } from './helpers/ch03.js';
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

async function dotCount(page) {
  return page.evaluate(() => document.querySelector('path.ch11-dots').getAttribute('d').match(/M/g).length);
}

test('no WebGL: chapter 11 bench, electrons and explore work without a canvas', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter11(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'woottersZurek', 'shrinks');

  await page.tap('[data-count="100"]');
  await expect.poll(() => dotCount(page)).toBe(100);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expect(page.locator('#explore-value')).toBeVisible();
  await expect(page.locator('svg.ch11-arms')).toHaveCount(1);

  await setRange(page, '#explore-angle', 90);
  await expect(page.locator('li[data-challenge="dark"]')).toHaveClass(/done/);
  expect((await screen(page)).explore.challenges).toContain('dark');

  await expectNoAxeViolations(page);
  const remaining = errors.filter((text) => !text.includes('Error creating WebGL context'));
  expect(remaining).toEqual([]);
});
