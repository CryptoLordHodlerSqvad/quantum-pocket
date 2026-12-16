import { test, expect } from './helpers/cards-test.js';
import { DOUBLE_TAP_MAX_MS } from '../../src/ui/bench-stage-view.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { HOME_YAW, doubleTap, emptyPoint, pinch, swipe, turnBench, view } from './helpers/view.js';
import { screen, reachBench } from './helpers/game.js';
import { chooseBenchView } from './helpers/schematic.js';

const SKIP_REASON = 'touch gestures are dispatched through the Chromium CDP';

test('bench view: a horizontal swipe on empty space turns the bench and keeps the places', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  const before = (await screen(page)).bench.slots;
  await turnBench(page);
  expect((await view(page)).yaw).toBeGreaterThan(-10);
  await expect(page.locator('.bench-reset')).toBeVisible();
  expect((await screen(page)).bench.slots).toEqual(before);
  expectNoConsoleErrors(errors);
});

test('bench view: a vertical swipe does not turn the bench', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  const cdp = await page.context().newCDPSession(page);
  await swipe(cdp, await emptyPoint(page), 0, 150);
  expect((await view(page)).yaw).toBeCloseTo(HOME_YAW, 1);
  expectNoConsoleErrors(errors);
});

test('bench view: a pinch from 60 to 180 px zooms in and widens the place boxes', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  const sourceWidth = ({ bench }) => bench.scene.taps.source.right - bench.scene.taps.source.left;
  const before = sourceWidth(await screen(page));
  const stage = await page.locator('.bench-stage').boundingBox();
  const centre = { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  await pinch(cdp, centre, 60, 180);

  await expect.poll(async () => (await view(page)).zoom).toBeGreaterThanOrEqual(2);
  expect((await view(page)).zoom).toBeLessThanOrEqual(2.5);
  await expect.poll(async () => sourceWidth(await screen(page))).toBeGreaterThan(before);
  expectNoConsoleErrors(errors);
});

test('bench view: reset after a turn brings the view home and hides the button', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  await turnBench(page);
  await page.tap('.bench-reset');
  await expect.poll(async () => view(page)).toMatchObject({ yaw: HOME_YAW, zoom: 1, changed: false });
  await expect(page.locator('.bench-reset')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('bench view: a double tap on empty space after a turn brings the view home', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  await turnBench(page);
  const cdp = await page.context().newCDPSession(page);
  await doubleTap(cdp, await emptyPoint(page), 120);
  await expect.poll(async () => (await view(page)).yaw).toBeCloseTo(HOME_YAW, 1);
  expectNoConsoleErrors(errors);
});

test('bench view: two taps further apart than a double tap leave the view turned', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  await turnBench(page);
  const turned = (await view(page)).yaw;
  const cdp = await page.context().newCDPSession(page);
  await doubleTap(cdp, await emptyPoint(page), DOUBLE_TAP_MAX_MS + 175);
  await page.waitForTimeout(1000);
  expect((await view(page)).yaw).toBeCloseTo(turned, 1);
  expect((await view(page)).changed).toBe(true);
  expectNoConsoleErrors(errors);
});

test('bench view: after a turn a tap on the source place still mounts the picked cavity', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  await turnBench(page);
  await page.tap('[data-instrument="cavity"]');
  const { source } = (await screen(page)).bench.scene.taps;
  await page.touchscreen.tap(
    (source.left + source.right) / 2 + 2,
    (source.top + source.bottom) / 2 + 2,
  );
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  expectNoConsoleErrors(errors);
});

test('bench view: with reduced motion the reset goes home at once', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  await turnBench(page);
  await page.tap('.bench-reset');
  expect((await view(page)).yaw).toBeCloseTo(HOME_YAW, 1);
  expectNoConsoleErrors(errors);
});
