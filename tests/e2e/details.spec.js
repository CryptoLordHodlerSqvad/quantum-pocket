import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import { playHypothesis, predict, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

async function animationNames(page) {
  return page.evaluate(() => document.getAnimations().map((a) => a.animationName));
}

async function clipPaths(page, selector) {
  return page.locator(selector).evaluateAll((nodes) =>
    nodes.map((node) => getComputedStyle(node).clipPath),
  );
}

async function openHypotheses(page, depth) {
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await page.tap(`[data-depth="${depth}"]`);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

test('year stamp only after the depth is chosen', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await expect(page.locator('#chapter-year')).toHaveCount(0);
  await expect(page.locator('.depth-card')).toHaveCount(3);

  await page.tap('[data-depth="explorer"]');
  const year = page.locator('#chapter-year');
  await expect(year).toBeVisible();
  await expect(year).toHaveClass(/stamping/);
  await expect(year).toHaveText('1900');
  await expect.poll(() => animationNames(page)).toContain('stamp-in');

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.goBack();
  await expectStage(page, 'read');
  await expect(year).toBeVisible();
  await expect(year).not.toHaveClass(/stamping/);
  expectNoConsoleErrors(errors);
});

test('hypothesis thumbnails draw once', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.addStyleTag({ content: '.chart-curves.chart-draw { animation-duration: 60s !important; }' });
  await openHypotheses(page, 'explorer');

  const curves = '.chapter-card .chart-curves';
  await expect(page.locator(`${curves}.chart-draw`).first()).toBeAttached();
  await expect.poll(() => animationNames(page)).toContain('curve-draw');
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect
    .poll(() => page.locator(`${curves}.chart-draw`).count())
    .toBe(0);

  await page.locator('.chapter-card').last().scrollIntoViewIfNeeded();
  await expect
    .poll(() => page.locator(`${curves}.chart-wait`).count())
    .toBe(0);

  await playHypothesis(page, 'explorer', 'wien', 'flat');
  await expect((await screen(page)).verdict.holds).toBe(false);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expect(page.locator(`${curves}.chart-draw`)).toHaveCount(0);
  await expect(page.locator(`${curves}.chart-wait`)).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('nature chart draws its curves and the counter rolls', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.addStyleTag({ content: '.chart-curves.chart-draw { animation-duration: 60s !important; }' });
  await openHypotheses(page, 'explorer');
  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await predict(page, 'explorer', 'flat');
  await expectStage(page, 'nature');

  const curves = page.locator('#chapter-nature .chart-curves');
  await expect(curves).toHaveClass(/chart-draw/);
  await page.evaluate(() => document.getAnimations().forEach((a) => {
    a.pause();
    a.currentTime = 300;
  }));
  const clip = await curves.evaluate((node) => getComputedStyle(node).clipPath);
  expect(clip).not.toBe('none');
  expect(clip.startsWith('inset(')).toBe(true);
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));

  const digit = page.locator('#chapter-count .count-reel .count-digit');
  await expect(digit).toHaveText('0');
  await advance(page, 2150);
  await expect(digit).toHaveText('3');
  await expect(digit).toHaveClass(/roll/);
  const count = page.locator('#chapter-count');
  await expect(count).toHaveAttribute('aria-atomic', 'true');
  const text = await count.textContent();
  expect(text).toContain('3');
  expect(text).toContain('8');
  expectNoConsoleErrors(errors);
});

test('reduced motion: no stamp, no drawing, no roll', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await page.tap('[data-depth="explorer"]');
  const year = page.locator('#chapter-year');
  await expect(year).toBeVisible();
  expect(await year.evaluate((node) => getComputedStyle(node).animationName)).toBe('none');

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  const thumbs = await clipPaths(page, '.chapter-card .chart-curves');
  expect(thumbs.length).toBeGreaterThan(0);
  expect(thumbs.every((clip) => clip === 'none')).toBe(true);

  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await predict(page, 'explorer', 'flat');
  await expectStage(page, 'nature');
  await advance(page, 2150);
  const digit = page.locator('#chapter-count .count-digit');
  await expect(digit).toHaveText('3');
  expect(await digit.evaluate((node) => getComputedStyle(node).animationName)).toBe('none');
  expectNoConsoleErrors(errors);
});
