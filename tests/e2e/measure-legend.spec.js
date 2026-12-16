import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { natureHeight } from '../../src/ui/nature-rules.js';
import { CHART_WIDTH } from '../../src/ui/chart.js';

const SAME_AS_YOURS = /same as yours|uguale alla tua/;

async function reachNature(page, hypothesis, choice) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await page.tap(`.chapter-card[data-hypothesis="${hypothesis}"] button:not(.term)`);
  await assembleBench(page);
  await page.tap(`[data-choice="${choice}"]`);
  await expect.poll(async () => (await readStage(page))).toBe('nature');
}

async function readStage(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()).stage);
}

async function advance(page, ms) {
  await page.evaluate((duration) => window.__game.advanceTime(duration), ms);
}

test.describe('measurement legends', () => {
  test('wien + line shows the ghost curve and its legend', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'wien', 'line');
    await advance(page, 1500);

    await expect(page.locator('#chapter-stage .curve-ghost')).toHaveCount(1);
    await expect(page.locator('.legend-hypothesis')).toHaveCount(1);
    await expect(page.locator('.legend-ghost')).toHaveCount(1);
    const marker = await page
      .locator('.legend-ghost')
      .evaluate((element) => {
        const style = getComputedStyle(element, '::before');
        return { content: style.content, width: style.width };
      });
    expect(marker.content).not.toBe('none');
    expect(marker.width).toBe('26px');
    expectNoConsoleErrors(errors);
  });

  test('planck + line: one merged legend, no ghost', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'planck', 'line');
    await advance(page, 1500);

    await expect(page.locator('#chapter-stage .curve-ghost')).toHaveCount(0);
    await expect(page.locator('.legend-ghost')).toHaveCount(0);
    const legends = page.locator('.legend-hypothesis');
    await expect(legends).toHaveCount(1);
    await expect(legends).toHaveText(SAME_AS_YOURS);
    expectNoConsoleErrors(errors);
  });

  test('wien + flat: one merged legend, no ghost', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'wien', 'flat');
    await advance(page, 1500);

    await expect(page.locator('#chapter-stage .curve-ghost')).toHaveCount(0);
    await expect(page.locator('.legend-ghost')).toHaveCount(0);
    const legends = page.locator('.legend-hypothesis');
    await expect(legends).toHaveCount(1);
    await expect(legends).toHaveText(SAME_AS_YOURS);
    expectNoConsoleErrors(errors);
  });

  test('planck + unknown: no ghost and no merged legend', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'planck', 'unknown');
    await advance(page, 1500);

    await expect(page.locator('#chapter-stage .curve-ghost')).toHaveCount(0);
    await expect(page.locator('.legend-ghost')).toHaveCount(0);
    await expect(page.locator('.legend-hypothesis')).not.toHaveText(SAME_AS_YOURS);
    expectNoConsoleErrors(errors);
  });

  test('verdict keeps both legends above the stamp', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'wien', 'line');
    await advance(page, 20000);
    await expect.poll(() => readStage(page)).toBe('verdict');

    await expect(page.locator('.legend-hypothesis')).toHaveCount(1);
    await expect(page.locator('.legend-ghost')).toHaveCount(1);
    const stamp = await page.locator('.chapter-stamp').boundingBox();
    for (const legend of [page.locator('.legend-hypothesis'), page.locator('.legend-ghost')]) {
      const box = await legend.boundingBox();
      expect(box.y).toBeLessThan(stamp.y);
    }
    expectNoConsoleErrors(errors);
  });

  test('nature chart height follows the viewport', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'wien', 'line');

    const viewportHeight = await page.evaluate(() => innerHeight);
    const box = await page.locator('#chapter-stage svg.chart').boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(
      (0.9 * box.width * natureHeight(viewportHeight)) / CHART_WIDTH,
    );
    expectNoConsoleErrors(errors);
  });
});

test.describe('measurement legends on a small phone', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test('the count stays above the chapter band without scrolling', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'wien', 'line');
    await advance(page, 1500);

    const count = await page.locator('#chapter-count').boundingBox();
    const band = await page.locator('.chapter-band').boundingBox();
    expect(count.y + count.height).toBeLessThanOrEqual(band.y);
    const scrollTop = await page.locator('#chapter').evaluate((element) => element.scrollTop);
    expect(scrollTop).toBe(0);
    expectNoConsoleErrors(errors);
  });

  test('nature chart uses the short height on a small phone', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachNature(page, 'wien', 'line');

    const viewportHeight = await page.evaluate(() => innerHeight);
    expect(natureHeight(viewportHeight)).toBe(240);
    const box = await page.locator('#chapter-stage svg.chart').boundingBox();
    expect(box.height).toBeGreaterThanOrEqual((0.9 * box.width * 240) / CHART_WIDTH);
    expect(box.height).toBeLessThanOrEqual((1.1 * box.width * 240) / CHART_WIDTH);
    expectNoConsoleErrors(errors);
  });
});
