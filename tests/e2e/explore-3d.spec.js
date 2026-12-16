import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, expectStaticFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { reachExplore, setTemperature } from './helpers/explore.js';
import { screen, expectStage } from './helpers/game.js';

const ORANGE_1500 = '#ff6d00';
const ORANGE_RGB_1500 = 'rgb(255, 109, 0)';
const ORANGE_RGB_1000 = 'rgb(255, 56, 0)';
const MIN_HOLE_PX = 56;
const MIN_CONTROL_PX = 48;

async function boxOf(page, selector) {
  return page.locator(selector).boundingBox();
}

test('explore: the 3D cavity sits in the top two thirds at 360×640', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./?seed=7');
  await reachExplore(page);

  const { explore } = await screen(page);
  expect(explore.scene.shown).toBe(true);
  expect(explore.scene.colour).toBe(ORANGE_1500);
  expect(explore.colour).toBe(ORANGE_1500);
  await expect(page.locator('#explore-box canvas')).toHaveCount(1);

  const box = await boxOf(page, '#explore-box');
  const row = await boxOf(page, '.explore-row');
  const band = await boxOf(page, '.chapter-band');
  expect(box.y + box.height).toBeLessThanOrEqual((640 * 2) / 3 + 1);
  expect(row.y + row.height).toBeLessThanOrEqual(band.y);

  await expect.poll(async () => {
    const { hole: h } = (await screen(page)).explore.scene;
    return Math.min(h.right - h.left, h.bottom - h.top);
  }).toBeGreaterThanOrEqual(MIN_HOLE_PX);
  const { hole } = (await screen(page)).explore.scene;
  expect(hole.right - hole.left).toBeGreaterThanOrEqual(MIN_HOLE_PX);
  expect(hole.bottom - hole.top).toBeGreaterThanOrEqual(MIN_HOLE_PX);
  expect(hole.left).toBeGreaterThanOrEqual(box.x);
  expect(hole.top).toBeGreaterThanOrEqual(box.y);
  expect(hole.right).toBeLessThanOrEqual(box.x + box.width);
  expect(hole.bottom).toBeLessThanOrEqual(box.y + box.height);
  await expect(page.locator('.explore-colour-note')).toContainText(/1[.,\s ]?747/);

  await expectStaticFrame(page);

  await page.tap('#explore-hotter');
  const hotter = (await screen(page)).explore;
  expect(hotter.scene.colour).toBe(hotter.colour);
  expect(hotter.scene.colour).not.toBe(ORANGE_1500);
  expectNoConsoleErrors(errors);
});

test('explore: the strip names the open challenge and shows a solved one', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);
  const strip = page.locator('#explore-strip');

  let { explore } = await screen(page);
  expect(explore.strip).toEqual({ key: 'explore.challengeOf', challenge: 'micron' });
  await expect(strip).not.toHaveClass(/\bdone\b/);

  await setTemperature(page, 2900);
  ({ explore } = await screen(page));
  expect(explore.strip).toEqual({ key: 'explore.challengeDone', challenge: 'micron' });
  await expect(strip).toHaveClass(/\bdone\b/);

  await page.tap('#explore-hotter');
  ({ explore } = await screen(page));
  expect(explore.strip).toEqual({ key: 'explore.challengeOf', challenge: 'visible' });
  await expect(strip).not.toHaveClass(/\bdone\b/);

  for (const value of [4200, 5800, 5900]) await setTemperature(page, value);
  ({ explore } = await screen(page));
  expect(explore.strip.key).toBe('explore.challengesAll');

  await expectNoAxeViolations(page);
  for (const selector of ['#explore-colder', '#explore-hotter']) {
    const target = await boxOf(page, selector);
    expect(target.width).toBeGreaterThanOrEqual(MIN_CONTROL_PX);
    expect(target.height).toBeGreaterThanOrEqual(MIN_CONTROL_PX);
  }
  expectNoConsoleErrors(errors);
});

test('explore: leaving gives the canvas back', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  const left = (await screen(page)).explore;
  expect(left.scene.shown).toBe(false);
  expect(await page.evaluate(() => document.querySelector('#scene').parentElement.id)).toBe('app');
  await expect(page.locator('#explore-box')).toHaveCount(0);

  await page.goBack();
  await expectStage(page, 'explore');
  expect((await screen(page)).explore.scene.shown).toBe(true);
  await expect(page.locator('#explore-box canvas')).toHaveCount(1);
  expectNoConsoleErrors(errors);
});

test.describe('without WebGL', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
        if (/webgl/.test(type)) return null;
        return original.call(this, type, ...rest);
      };
    });
  });

  test('explore: a CSS disc shows the colour', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('./?seed=7');
    await reachExplore(page);

    expect((await screen(page)).explore.scene).toBeNull();
    const disc = page.locator('#explore-box #explore-colour');
    await expect(disc).toBeVisible();
    await expect(disc).toHaveCSS('background-color', ORANGE_RGB_1500);

    await setTemperature(page, 1000);
    await expect(disc).toHaveCSS('background-color', ORANGE_RGB_1000);

    const relevant = errors.filter((text) => !text.includes('Error creating WebGL context'));
    expect(relevant).toEqual([]);
  });
});
