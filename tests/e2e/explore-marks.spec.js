import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { reachExplore, setTemperature } from './helpers/explore.js';
import { screen } from './helpers/game.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
const markTemperature = (id) => chapter.explore.marks.find((mark) => mark.id === id).temperature;
const CANDLE = markTemperature('candle');
const SUN_SHOWN = 5800;
const BETWEEN_MARKS = 2300;

async function openExplore(page) {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./?seed=7');
  await reachExplore(page);
  return errors;
}

async function markState(page) {
  return (await screen(page)).explore.marks;
}

test('explore marks: the candle and bulb marks show, the sun waits for its challenge', async ({ page }) => {
  const errors = await openExplore(page);

  expect(await markState(page)).toEqual({ visible: ['candle', 'bulb'], near: null });
  await expect(page.locator('.explore-marks')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.explore-mark[data-mark="sun"]')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('explore marks: a mark lights up near its temperature', async ({ page }) => {
  const errors = await openExplore(page);
  const slider = page.locator('#explore-temperature');
  const value = page.locator('#explore-value');

  await setTemperature(page, CANDLE);
  expect((await markState(page)).near).toBe('candle');
  await expect(page.locator('.explore-mark[data-mark="candle"]')).toHaveClass(/near/);
  const valueText = await value.textContent();
  const valueTextAtMark = await slider.getAttribute('aria-valuetext');
  expect(valueTextAtMark).not.toBe(valueText);
  expect(valueTextAtMark).toContain(valueText);

  await setTemperature(page, BETWEEN_MARKS);
  expect((await markState(page)).near).toBeNull();
  expect(await slider.getAttribute('aria-valuetext')).toBe(await value.textContent());
  expectNoConsoleErrors(errors);
});

test('explore marks: the sun mark appears with its challenge', async ({ page }) => {
  const errors = await openExplore(page);

  await setTemperature(page, SUN_SHOWN);
  const marks = await markState(page);
  expect((await screen(page)).explore.challenges).toContain('sun');
  expect(marks.visible).toEqual(['candle', 'bulb', 'sun']);
  expect(marks.near).toBe('sun');
  await expect(page.locator('.explore-mark[data-mark="sun"]')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('explore marks: marks sit over the track, in order, without horizontal scroll', async ({ page }) => {
  const errors = await openExplore(page);
  await setTemperature(page, SUN_SHOWN);

  const track = await page.locator('#explore-temperature').boundingBox();
  const icons = await Promise.all(
    ['candle', 'bulb', 'sun'].map((id) => page.locator(`.explore-mark[data-mark="${id}"] svg`).boundingBox()),
  );
  for (const icon of icons) {
    const centre = icon.x + icon.width / 2;
    expect(centre).toBeGreaterThanOrEqual(track.x);
    expect(centre).toBeLessThanOrEqual(track.x + track.width);
  }
  const [candle, bulb, sun] = icons;
  expect(candle.x + candle.width).toBeLessThanOrEqual(bulb.x);
  expect(bulb.x + bulb.width).toBeLessThanOrEqual(sun.x);

  const scroll = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scroll.scrollWidth).toBeLessThanOrEqual(scroll.innerWidth);

  const row = await page.locator('.explore-row').boundingBox();
  const band = await page.locator('.chapter-band').boundingBox();
  expect(row.y + row.height).toBeLessThanOrEqual(band.y);
  await expect(page.locator('#explore-temperature')).toHaveAttribute('aria-label', /.+/);
  expectNoConsoleErrors(errors);
});

test('explore marks: axe stays clean with the marks', async ({ page }) => {
  const errors = await openExplore(page);
  await setTemperature(page, SUN_SHOWN);

  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
