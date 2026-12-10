import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const WIDTHS = [320, 412];
const HEIGHT = 800;

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function expectChapterFits(page, width) {
  const buttons = page.locator('#chapter button:visible');
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    const button = buttons.nth(i);
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 0.5);
  }
}

async function expectHeadingTwoLinesMax(page) {
  const heading = page.locator('#chapter h1');
  await expect(heading).toBeVisible();
  const { height, lineHeight } = await heading.evaluate((element) => ({
    height: element.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(element).lineHeight),
  }));
  expect(height).toBeLessThanOrEqual(2.6 * lineHeight);
}

for (const width of WIDTHS) {
  test(`chapter header and buttons fit at ${width}px wide`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width, height: HEIGHT });
    await page.goto('./?seed=7');
    await page.tap('#chapter-entry');
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
    await expectStage(page, 'read');
    await expectHeadingTwoLinesMax(page);
    await expectChapterFits(page, width);

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expectHeadingTwoLinesMax(page);
    await expectChapterFits(page, width);

    await page.tap('.chapter-card[data-hypothesis="wien"] button');
    await expectStage(page, 'bench');
  await assembleBench(page);
    await expectHeadingTwoLinesMax(page);
    await expectChapterFits(page, width);

    await page.tap('[data-choice="flat"]');
    await expectStage(page, 'nature');
    await advance(page, 20000);
    await expectStage(page, 'verdict');
    await expectHeadingTwoLinesMax(page);
    await expectChapterFits(page, width);
    expectNoConsoleErrors(errors);
  });
}
