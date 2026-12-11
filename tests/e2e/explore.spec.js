import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';

const WIEN_B_MICRONS_K = 2897.771955;

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function setTemperature(page, value) {
  await page.evaluate((next) => {
    const range = document.querySelector('#explore-temperature');
    range.value = String(next);
    range.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

async function reachExplore(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

test('explore stage: colder shows off-scale, challenges stay done, history follows', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);
  expect((await screen(page)).explore.temperature).toBe(1500);

  for (let i = 0; i < 5; i += 1) {
    await page.tap('#explore-colder');
  }
  expect((await screen(page)).explore.temperature).toBe(1000);
  await expect(page.locator('#explore-offscale')).toBeVisible();
  const cold = (await screen(page)).explore;
  expect(cold.colour).toBe('#ff3800');
  expect(cold.scene.colour).toBe('#ff3800');

  await setTemperature(page, 2900);
  expect((await screen(page)).explore.challenges).toContain('micron');

  await setTemperature(page, 4200);
  expect((await screen(page)).explore.challenges).toContain('visible');

  await setTemperature(page, 5800);
  let { explore } = await screen(page);
  expect(explore.challenges).toContain('sun');
  expect(Math.abs(explore.peakMicrons - WIEN_B_MICRONS_K / 5800)).toBeLessThan(0.001);

  await setTemperature(page, 1000);
  ({ explore } = await screen(page));
  expect(explore.challenges).toEqual(expect.arrayContaining(['micron', 'visible', 'sun']));

  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalScroll(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  expectNoConsoleErrors(errors);
});

test('explore chart: a curve above the range leaves through the plot edge', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);
  await setTemperature(page, 1500);
  const curve = page.locator('polyline[data-curve="rayleighJeans"]');
  await expect(curve).toHaveAttribute('clip-path', /url\(#chart-clip-\d+\)/);
  const ys = (await curve.getAttribute('points'))
    .trim()
    .split(/\s+/)
    .map((pair) => Number(pair.split(',')[1]));
  expect(ys.some((y) => y < 8)).toBe(true);
  expectNoConsoleErrors(errors);
});

test('explore peak: two significant digits for the factor, two decimals for the wavelength', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);
  const peak = page.locator('#explore-peak');

  await setTemperature(page, 1100);
  await expect(peak).toContainText(/1[.,]6\b/);

  await setTemperature(page, 5800);
  await expect(peak).toContainText(/0[.,]50\b/);
  await expect(peak).toContainText(/6[.,\s\u00a0]?564\b/);
  expectNoConsoleErrors(errors);
});

test('explore legend and y label: Rayleigh-Jeans is dotted, the y label sits inside the chart', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);

  const curve = page.locator('polyline[data-curve="rayleighJeans"]');
  const dash = await curve.evaluate((node) => getComputedStyle(node).strokeDasharray);
  expect(dash).not.toBe('none');

  const legendTop = await page
    .locator('.legend-today')
    .evaluate((node) => getComputedStyle(node, '::before').borderTopStyle);
  expect(legendTop).toBe('dotted');

  const yLabel = page.locator('#chapter-explore svg text[x="0"][y="14"]');
  await expect(yLabel).toHaveCount(1);
  expect(await yLabel.getAttribute('transform')).toBeNull();
  const top = await yLabel.evaluate((node) => {
    const svg = node.ownerSVGElement.getBoundingClientRect();
    return node.getBoundingClientRect().top - svg.top;
  });
  expect(top).toBeGreaterThanOrEqual(0);
  expectNoConsoleErrors(errors);
});

test('explore curve band: at 1000 K the Rayleigh-Jeans points stay in a small band', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);
  await setTemperature(page, 1000);
  const curve = page.locator('polyline[data-curve="rayleighJeans"]');
  const ys = (await curve.getAttribute('points'))
    .trim()
    .split(/\s+/)
    .map((pair) => Number(pair.split(',')[1]));
  for (const y of ys) {
    expect(y).toBeGreaterThanOrEqual(-300);
    expect(y).toBeLessThanOrEqual(600);
  }
  await expect(page.locator('.legend-today')).toHaveCount(1);
  const dotted = await page
    .locator('.legend-today')
    .evaluate((node) => getComputedStyle(node, '::before').borderTopStyle);
  expect(dotted).toBe('dotted');
  expectNoConsoleErrors(errors);
});
