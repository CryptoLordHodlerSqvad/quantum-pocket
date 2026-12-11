import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
}

async function testHypothesis(page, id) {
  await page.tap(`.chapter-card[data-hypothesis="${id}"] button`);
  await expectStage(page, 'bench');
  await assembleBench(page);
}

async function pickChoice(page, id) {
  await page.tap(`[data-choice="${id}"]`);
  await expectStage(page, 'nature');
}

async function measureWien(page) {
  await openChapter(page);
  await page.tap('#chapter-action');
  await testHypothesis(page, 'wien');
  await pickChoice(page, 'flat');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
}

test('chapter 1 journey: wrong hypothesis is discarded, Planck holds, history opens', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await expect(page.locator('#chapter-problem')).toBeVisible();

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  const cards = page.locator('.chapter-card');
  await expect(cards).toHaveCount(2);
  await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveCount(1);
  await expect(page.locator('.chapter-card[data-hypothesis="planck"]')).toHaveCount(1);
  await expect(page.locator('.chapter-card[data-hypothesis="rayleighJeans"]')).toHaveCount(0);
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalScroll(page);

  await testHypothesis(page, 'wien');
  await expect(page.locator('.chapter-choice')).toHaveCount(3);
  await pickChoice(page, 'flat');
  await advance(page, 20000);
  let state = await screen(page);
  expect(state.points).toBe(8);
  expect(state.verdict.holds).toBe(false);
  expect(state.verdict.temperature).toBe(1474);
  await expect(page.locator('.chapter-stamp').first()).toBeVisible();
  await expect(page.locator('#chapter-gap')).toHaveText(/\d/);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);

  await testHypothesis(page, 'planck');
  await pickChoice(page, 'line');
  await advance(page, 20000);
  state = await screen(page);
  expect(state.verdict.holds).toBe(true);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect(page.locator('.chapter-history')).toHaveCount(3);
  await expect(page.locator('.chapter-anecdote')).toHaveCount(0);

  await page.locator('#chapter button', { hasText: /Back|Indietro/ }).tap();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  expectNoConsoleErrors(errors);
});

test('pausing the nature measurement freezes the points until resumed', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await testHypothesis(page, 'planck');
  await pickChoice(page, 'line');

  await advance(page, 1500);
  expect((await screen(page)).points).toBe(2);

  await page.tap('#chapter-action');
  expect((await screen(page)).paused).toBe(true);
  await advance(page, 5000);
  expect((await screen(page)).points).toBe(2);

  await page.tap('#chapter-action');
  await advance(page, 700);
  expect((await screen(page)).points).toBe(3);
  expectNoConsoleErrors(errors);
});

test('the same seed gives the same measurements, another seed a different one', async ({
  browser,
}) => {
  const measuredWith = async (seed) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = trackConsoleErrors(page);
    await page.goto(`./?seed=${seed}`);
    await measureWien(page);
    const { measured } = await screen(page);
    expectNoConsoleErrors(errors);
    await context.close();
    return measured;
  };

  const first = await measuredWith(7);
  const second = await measuredWith(7);
  expect(second).toEqual(first);
  const other = await measuredWith(8);
  expect(other[0]).not.toBe(first[0]);
});

test('the nature chart shows tick values and the reference line', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await testHypothesis(page, 'wien');
  await pickChoice(page, 'flat');
  await advance(page, 20000);

  const ticks = await page.locator('#chapter svg .chart-tick').allTextContents();
  expect(ticks.some((label) => /^1[.,]?200$/.test(label))).toBe(true);
  expect(ticks).toContain('1');
  await expect(page.locator('#chapter svg .chart-reference')).toHaveCount(1);
  expectNoConsoleErrors(errors);
});

test('hypothesis cards stay inside the phone viewport', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  const viewport = page.viewportSize();
  const targets = page.locator('.chapter-card, .chapter-card button');
  const count = await targets.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    const target = targets.nth(i);
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  }
  expectNoConsoleErrors(errors);
});
