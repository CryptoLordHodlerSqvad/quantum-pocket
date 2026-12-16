import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { reachExplore } from './helpers/explore.js';
import { screen, expectStage } from './helpers/game.js';

const MIN_BOX_PX = 240;
const MIN_HOLE_PX = 56;

async function boxOf(page, selector) {
  return page.locator(selector).boundingBox();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./?seed=7');
});

test('explore at 360×640: the box is at least 240 px and the label stays above the hole', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachExplore(page);

  const box = await boxOf(page, '#explore-box');
  const label = await boxOf(page, '.explore-label');
  const { hole } = (await screen(page)).explore.scene;
  expect(box.height).toBeGreaterThanOrEqual(MIN_BOX_PX);
  expect(label.y + label.height).toBeLessThanOrEqual(hole.top);
  expect(hole.right - hole.left).toBeGreaterThanOrEqual(MIN_HOLE_PX);
  expect(hole.bottom - hole.top).toBeGreaterThanOrEqual(MIN_HOLE_PX);
  expectNoConsoleErrors(errors);
});

test('explore at 360×640: slider row and peak line sit above the bottom band', async ({ page }) => {
  await reachExplore(page);

  const row = await boxOf(page, '.explore-row');
  const peak = await boxOf(page, '#explore-peak');
  const band = await boxOf(page, '.chapter-band');
  const scrollTop = await page.evaluate(() => document.querySelector('#chapter').scrollTop);
  expect(scrollTop).toBe(0);
  expect(row.y + row.height).toBeLessThanOrEqual(band.y);
  expect(peak.y + peak.height).toBeLessThanOrEqual(band.y);
});

test('explore keeps the chapter title for screen readers', async ({ page }) => {
  await reachExplore(page);

  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveCount(1);
  const text = await page.evaluate(() => document.querySelector('#chapter h1').textContent);
  expect(text.trim()).not.toBe('');
  await expect(heading).toHaveText(text);
  const box = await heading.boundingBox();
  expect(box.height).toBeLessThanOrEqual(1);
});

test('the title stays visible on the read stage', async ({ page }) => {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');

  const box = await boxOf(page, '#chapter h1');
  expect(box.height).toBeGreaterThan(20);
});
