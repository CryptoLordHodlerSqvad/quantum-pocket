import { expect } from '@playwright/test';
import { screen } from './game.js';

export const HOME_YAW = -34.4;
export const GRID_PX = 10;
export const CLEAR_PX = 4;

export async function view(page) {
  return (await screen(page)).bench.scene.view;
}

export function contains(rect, x, y, grow) {
  return (
    x >= rect.left - grow && x <= rect.right + grow && y >= rect.top - grow && y <= rect.bottom + grow
  );
}

export function toRect(box) {
  return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
}

export async function emptyPoint(page) {
  const stage = toRect(await page.locator('.bench-stage').boundingBox());
  const buttons = await page.locator('.bench-view-btn:visible').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }));
  const { taps } = (await screen(page)).bench.scene;
  for (let y = stage.top + CLEAR_PX; y <= stage.bottom - CLEAR_PX; y += GRID_PX) {
    for (let x = stage.left + CLEAR_PX; x <= stage.right - CLEAR_PX; x += GRID_PX) {
      const onButton = buttons.some((rect) => contains(rect, x, y, CLEAR_PX));
      const onPlace = Object.values(taps).some((rect) => contains(rect, x, y, CLEAR_PX));
      if (!onButton && !onPlace) return { x, y };
    }
  }
  throw new Error('no empty point on the bench stage');
}

const PINCH_STEPS = 10;
const SWIPE_STEPS = 12;
const MOVE_S = 0.016;
const REST_S = 0.1;

function dispatch(cdp, type, touchPoints, timestamp) {
  return cdp.send('Input.dispatchTouchEvent', { type, touchPoints, timestamp });
}

export async function doubleTap(cdp, point, gapMs) {
  const start = Date.now() / 1000;
  const down = [{ id: 0, x: point.x, y: point.y }];
  await dispatch(cdp, 'touchStart', down, start);
  await dispatch(cdp, 'touchEnd', [], start + 0.01);
  await dispatch(cdp, 'touchStart', down, start + gapMs / 1000);
  await dispatch(cdp, 'touchEnd', [], start + gapMs / 1000 + 0.01);
}

// Timestamps keep Chromium from reading a release velocity, so the gesture ends at rest.
export async function swipe(cdp, from, dx, dy) {
  const start = Date.now() / 1000;
  await dispatch(cdp, 'touchStart', [{ id: 0, x: from.x, y: from.y }], start);
  for (let step = 1; step <= SWIPE_STEPS; step += 1) {
    const x = from.x + (dx * step) / SWIPE_STEPS;
    const y = from.y + (dy * step) / SWIPE_STEPS;
    await dispatch(cdp, 'touchMove', [{ id: 0, x, y }], start + step * MOVE_S);
  }
  await dispatch(cdp, 'touchEnd', [], start + SWIPE_STEPS * MOVE_S + REST_S);
}

export async function pinch(cdp, centre, fromGap, toGap) {
  const start = Date.now() / 1000;
  const points = (gap) => [
    { id: 0, x: centre.x - gap / 2, y: centre.y },
    { id: 1, x: centre.x + gap / 2, y: centre.y },
  ];
  await dispatch(cdp, 'touchStart', points(fromGap), start);
  for (let step = 1; step <= PINCH_STEPS; step += 1) {
    const gap = fromGap + ((toGap - fromGap) * step) / PINCH_STEPS;
    await dispatch(cdp, 'touchMove', points(gap), start + step * MOVE_S);
  }
  await dispatch(cdp, 'touchEnd', [], start + PINCH_STEPS * MOVE_S + REST_S);
}

export async function turnBench(page) {
  const cdp = await page.context().newCDPSession(page);
  await swipe(cdp, await emptyPoint(page), 150, 0);
  await expect.poll(async () => (await view(page)).changed).toBe(true);
}
