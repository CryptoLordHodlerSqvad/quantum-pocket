import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter11, playToVerdict } from './helpers/ch11.js';
import { setRange } from './helpers/ch03.js';
import { expectNoConsoleErrors, expectStaticFrame, trackConsoleErrors } from './helpers/page-checks.js';

async function reachExplore(page) {
  await openChapter11(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'woottersZurek', 'shrinks');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

async function explorerTexts(page, angle) {
  const numbers = await page.evaluate(async (angle) => {
    const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
    const { markerValues } = await import(new URL('src/chapters/ch11-explore.js', document.baseURI).href);
    const { V, D, L } = markerValues(angle);
    const lang = document.documentElement.lang;
    const two = (value) => formatTimes(lang, value, 2);
    return { v: two(V), d: two(D), sum: two(V * V + D * D), percent: Math.round(100 * L) };
  }, angle);
  return {
    value: await expectedTextInPage(page, 'ch11.explore.value', 'explorer', {
      v: numbers.v,
      d: numbers.d,
      sum: numbers.sum,
    }),
    guess: await expectedTextInPage(page, 'ch11.explore.guess', 'explorer', { percent: numbers.percent }),
  };
}

async function armD(page, angle) {
  return page.evaluate(async (angle) => {
    const { armPath } = await import(new URL('src/ui/ch11-drawing.js', document.baseURI).href);
    return armPath(angle);
  }, angle);
}

test('explore: the plate angle sets the visibility, the guess and the arms', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  await expect(page.locator('#explore-angle')).toHaveValue('0');
  await expect(page.locator('#explore-value')).toHaveText((await explorerTexts(page, 0)).value);
  await expect(page.locator('li[data-challenge].done')).toHaveCount(0);

  await setRange(page, '#explore-angle', 45);
  await expect.poll(async () => (await screen(page)).explore.angle).toBe(45);
  const at45 = await explorerTexts(page, 45);
  await expect(page.locator('#explore-value')).toHaveText(at45.value);
  await expect(page.locator('#ch11-guess')).toHaveText(at45.guess);
  await expect(page.locator('path.ch11-arm.b')).toHaveAttribute('d', await armD(page, 45));

  await setRange(page, '#explore-angle', 59);
  await page.tap('#explore-angle-more');
  await expect.poll(async () => (await screen(page)).explore.angle).toBe(60);
  await expect(page.locator('li[data-challenge="half"]')).toHaveClass(/done/);

  await setRange(page, '#explore-angle', 30);
  await expect(page.locator('li[data-challenge="three-in-four"]')).toHaveClass(/done/);

  await setRange(page, '#explore-angle', 90);
  await expect(page.locator('li[data-challenge="dark"]')).toHaveClass(/done/);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual([
    'half',
    'three-in-four',
    'dark',
  ]);

  await expectStaticFrame(page);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
