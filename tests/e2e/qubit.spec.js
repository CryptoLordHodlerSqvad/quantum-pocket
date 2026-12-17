import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';
import { screen } from './helpers/game.js';
import { seedMet } from './helpers/met.js';

test.beforeEach(({ page }) => seedMet(page));

const HUNDRED = /Measure a hundred|Misura cento/;
const RESET = /Reset|Azzera/;

async function openQubit(page) {
  await page.locator('#qubit-entry').scrollIntoViewIfNeeded();
  await page.tap('#qubit-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('qubit');
}

test('the qubit screen opens from the shell menu and goes back', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await expect(page.locator('#main-action')).toBeVisible();
  await openQubit(page);
  await expect(page.locator('#main-action')).toBeHidden();
  expect((await screen(page)).p0).toBe(1);
  await page.locator('#qubit button', { hasText: /Back|Indietro/ }).tap();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  expectNoConsoleErrors(errors);
});

test('H then a hundred measurements gives a fair coin, and reset clears the counts', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openQubit(page);
  await page.locator('#qubit button[data-gate="H"]').tap();
  const half = await screen(page);
  expect(Math.abs(half.p0 - 0.5)).toBeLessThan(1e-9);
  expect(Math.abs(half.p1 - 0.5)).toBeLessThan(1e-9);
  await page.locator('#qubit button', { hasText: HUNDRED }).tap();
  const measured = await screen(page);
  expect(measured.runs).toBe(100);
  expectWithinSigma(measured.counts[1], 50, binomialSigma(100, 0.5));
  await page.locator('#qubit button', { hasText: RESET }).tap();
  const cleared = await screen(page);
  expect(cleared.counts).toEqual([0, 0]);
  expect(cleared.runs).toBe(0);
  expectNoConsoleErrors(errors);
});

test('X then a hundred measurements always reads one', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openQubit(page);
  await page.locator('#qubit button[data-gate="X"]').tap();
  await page.locator('#qubit button', { hasText: HUNDRED }).tap();
  expect((await screen(page)).counts).toEqual([0, 100]);
  expectNoConsoleErrors(errors);
});

test('a 60 degree rotation gives a probability of one quarter for one', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openQubit(page);
  await page.locator('#qubit button[data-gate="R"]').tap();
  expect(Math.abs((await screen(page)).p1 - 0.25)).toBeLessThan(1e-9);
  expectNoConsoleErrors(errors);
});

test('the same seed gives the same counts', async ({ browser }) => {
  const runs = [];
  for (let i = 0; i < 2; i += 1) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = trackConsoleErrors(page);
    await seedMet(page);
    await page.goto('./?seed=7');
    await openQubit(page);
    await page.locator('#qubit button[data-gate="H"]').tap();
    await page.locator('#qubit button', { hasText: HUNDRED }).tap();
    runs.push((await screen(page)).counts);
    expectNoConsoleErrors(errors);
    await context.close();
  }
  expect(runs[1]).toEqual(runs[0]);
});

test('the open qubit screen passes axe, the 44 px rule and fits 320 px', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openQubit(page);
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalScroll(page);
  expectNoConsoleErrors(errors);
});
