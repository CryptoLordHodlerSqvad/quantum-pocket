import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, waitForGame } from './helpers/game.js';
import { seedMet } from './helpers/met.js';

test.beforeEach(({ page }) => seedMet(page));

async function openLab(page) {
  await page.locator('#lab-entry').scrollIntoViewIfNeeded();
  await page.tap('#lab-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('lab');
}

test('the lab opens from the main action and goes back to the shell', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await expect(page.locator('#main-action')).toBeVisible();
  await openLab(page);
  await expect(page.locator('#main-action')).toBeHidden();
  await page.goBack();
  expect((await screen(page)).screen).toBe('shell');
  await expect(page.locator('#main-action')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('the steppers move n, l and m and the name follows', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  const plusN = page.locator('.lab-row[data-key="n"] button').nth(1);
  const plusL = page.locator('.lab-row[data-key="l"] button').nth(1);
  const minusM = page.locator('.lab-row[data-key="m"] button').nth(0);
  await plusN.tap();
  await plusL.tap();
  await minusM.tap();
  await minusM.tap();
  const state = await screen(page);
  expect({ n: state.n, l: state.l, m: state.m }).toEqual({ n: 3, l: 2, m: -2 });
  await expect(page.locator('#lab-name')).toHaveText('3dxy');
  expectNoConsoleErrors(errors);
});

test('the open lab passes axe, the 44 px rule and fits 320 px', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoHorizontalScroll(page);
  expectNoConsoleErrors(errors);
});

test('the open lab leaves no drawing area under the panel', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  const drawingAboveLab = async () => {
    const scene = await page.locator('#scene').boundingBox();
    const lab = await page.locator('#lab').boundingBox();
    return scene.y + scene.height <= lab.y + 1;
  };
  await expect.poll(drawingAboveLab).toBe(true);
  await page.setViewportSize({ width: 320, height: 640 });
  await expect.poll(drawingAboveLab).toBe(true);
  expectNoConsoleErrors(errors);
});

test('2p fills 20000 measurements, draws on drag and on rotate, then stays still', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  await expect
    .poll(async () => (await screen(page)).points, { timeout: 30000 })
    .toBe(20000);
  let still = (await screen(page)).render.frame;
  for (;;) {
    await page.waitForTimeout(300);
    const next = (await screen(page)).render.frame;
    if (next === still) break;
    still = next;
  }
  await page.waitForTimeout(1000);
  expect((await screen(page)).render.frame).toBe(still);
  const canvas = await page.locator('#scene').boundingBox();
  const beforeDrag = (await screen(page)).render.frame;
  await page.mouse.move(canvas.x + 20, canvas.y + 20);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 60, canvas.y + 40);
  await page.mouse.up();
  await expect.poll(async () => (await screen(page)).render.frame).toBeGreaterThan(beforeDrag);
  const beforeTurn = (await screen(page)).render.frame;
  await page.locator('#lab button[data-turn="left"]').tap();
  await expect.poll(async () => (await screen(page)).render.frame).toBeGreaterThan(beforeTurn);
  expectNoConsoleErrors(errors);
});

for (const [locale, word] of [
  ['it-IT', 'misura'],
  ['en-US', 'measurement'],
]) {
  test.describe(locale, () => {
    test.use({ locale });

    test('the explain text shows the engine numbers in the page language', async ({ page }) => {
      const errors = trackConsoleErrors(page);
      await page.goto('./');
      await openLab(page);
      const plusN = page.locator('.lab-row[data-key="n"] button').nth(1);
      const minusL = page.locator('.lab-row[data-key="l"] button').nth(0);
      await plusN.tap();
      await minusL.tap();
      const state = await screen(page);
      expect(state.nodes).toBe(2);
      expect(Math.abs(state.energyEv - -1.5109)).toBeLessThan(1e-3);
      const explain = page.locator('#lab-explain');
      await expect(explain).not.toBeEmpty();
      const text = await explain.textContent();
      expect(text).not.toContain('{');
      expect(text).toContain(word);
      expectNoConsoleErrors(errors);
    });
  });
}

test('the Back button returns to the shell', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  await page.locator('#lab button', { hasText: /Back|Indietro/ }).tap();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  expectNoConsoleErrors(errors);
});

test('at 320 px each row label fits and clears its minus button', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const key of ['n', 'l', 'm']) {
    const row = page.locator(`.lab-row[data-key="${key}"]`);
    const label = row.locator('.lab-label');
    const minus = row.locator('button').nth(0);
    const fits = await label.evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
    const a = await label.boundingBox();
    const b = await minus.boundingBox();
    const overlaps =
      a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlaps).toBe(false);
  }
  expectNoConsoleErrors(errors);
});

test('the view width is a positive integer', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  const { viewWidth } = await screen(page);
  expect(Number.isInteger(viewWidth)).toBe(true);
  expect(viewWidth).toBeGreaterThan(0);
  expectNoConsoleErrors(errors);
});

test('leaving the lab frees the cloud GPU memory and reopening draws again', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await expect(page.locator('#main-action')).toBeVisible();
  const shellGeometries = (await screen(page)).render.geometries;
  await openLab(page);
  await expect
    .poll(async () => (await screen(page)).points, { timeout: 30000 })
    .toBe(20000);
  await page.goBack();
  await expect
    .poll(async () => (await screen(page)).render.geometries)
    .toBe(shellGeometries);
  await openLab(page);
  await expect
    .poll(async () => (await screen(page)).points, { timeout: 30000 })
    .toBe(20000);
  await expect
    .poll(async () => (await screen(page)).render.geometries)
    .toBeGreaterThan(shellGeometries);
  expectNoConsoleErrors(errors);
});
