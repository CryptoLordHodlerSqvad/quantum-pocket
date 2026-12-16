import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { HOME_YAW, view } from './helpers/view.js';
import { reachBench } from './helpers/game.js';
import { chooseBenchView } from './helpers/schematic.js';

const TURN_STEP = 15;
const TAP_WAIT_MS = 250;

async function openBench(page) {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');
  return errors;
}

test('bench view buttons: the group holds four buttons, reset hidden, zoom out off at start', async ({
  page,
}) => {
  const errors = await openBench(page);

  const group = page.locator('.bench-view');
  await expect(group).toHaveAttribute('role', 'group');
  expect(await group.getAttribute('aria-label')).toBeTruthy();

  const stage = await page.locator('.bench-stage').boundingBox();
  for (const selector of ['.bench-turn-left', '.bench-zoom-out', '.bench-turn-right', '.bench-zoom-in']) {
    const button = page.locator(selector);
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(stage.x);
    expect(box.y).toBeGreaterThanOrEqual(stage.y);
    expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
    expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height);
  }
  await expect(page.locator('.bench-reset')).toBeHidden();
  await expect(page.locator('.bench-zoom-out')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('.bench-zoom-in')).toHaveAttribute('aria-disabled', 'false');
  expectNoConsoleErrors(errors);
});

test('bench view buttons: turn right by tap', async ({ page }) => {
  const errors = await openBench(page);

  await page.tap('.bench-turn-right');
  await expect.poll(() => view(page).then((v) => v.yaw)).toBeCloseTo(HOME_YAW + TURN_STEP, 0);
  await expect(page.locator('.bench-reset')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('bench view buttons: zoom in to the limit and reset', async ({ page }) => {
  const errors = await openBench(page);

  for (let tap = 0; tap < 3; tap += 1) {
    await page.tap('.bench-zoom-in');
    await page.waitForTimeout(TAP_WAIT_MS);
  }
  await expect.poll(() => view(page).then((v) => v.zoom)).toBe(2.5);
  await expect(page.locator('.bench-zoom-in')).toHaveAttribute('aria-disabled', 'true');

  await page.tap('.bench-zoom-in', { force: true });
  await page.waitForTimeout(TAP_WAIT_MS);
  expect((await view(page)).zoom).toBe(2.5);

  await page.tap('.bench-reset');
  await expect.poll(() => view(page)).toMatchObject({ zoom: 1, changed: false });
  await expect.poll(() => view(page).then((v) => v.yaw)).toBeCloseTo(HOME_YAW, 0);
  await expect(page.locator('.bench-reset')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('bench view buttons: keyboard turns the bench left', async ({ page }) => {
  const errors = await openBench(page);

  await page.locator('.bench-turn-left').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(TAP_WAIT_MS);
  await page.keyboard.press('Space');
  await expect.poll(() => view(page).then((v) => v.yaw)).toBeCloseTo(HOME_YAW - 2 * TURN_STEP, 0);
  expectNoConsoleErrors(errors);
});

test('bench view buttons: turn left stops at the limit', async ({ page }) => {
  const errors = await openBench(page);

  for (let tap = 0; tap < 3; tap += 1) {
    await page.tap('.bench-turn-left');
    await page.waitForTimeout(TAP_WAIT_MS);
  }
  await expect.poll(() => view(page).then((v) => v.yaw)).toBe(-70);
  await expect(page.locator('.bench-turn-left')).toHaveAttribute('aria-disabled', 'true');
  expectNoConsoleErrors(errors);
});

test('bench view buttons: reduced motion turns the bench at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openBench(page);

  await page.tap('.bench-turn-right');
  expect((await view(page)).yaw).toBeCloseTo(HOME_YAW + TURN_STEP, 0);
  expectNoConsoleErrors(errors);
});

test('bench view buttons: icons and signs are 24 px with one stroke weight (#229)', async ({ page }) => {
  const errors = await openBench(page);
  await page.tap('.bench-turn-right');
  await expect(page.locator('.bench-reset')).toBeVisible();

  const icons = await page.locator('.bench-view-btn').evaluateAll((buttons) =>
    buttons.map((button) => {
      const svg = button.querySelector('svg');
      const box = svg.getBoundingClientRect();
      return { text: button.textContent, width: box.width, height: box.height, stroke: getComputedStyle(svg).strokeWidth };
    }),
  );
  expect(icons).toHaveLength(5);
  for (const icon of icons) {
    expect(icon).toMatchObject({ text: '', width: 24, height: 24 });
    expect(icon.stroke).toBe(icons[0].stroke);
  }
  expectNoConsoleErrors(errors);
});
