import { expect } from '@playwright/test';

export const HOME_YAW = -34.4;
export const GRID_PX = 10;
export const CLEAR_PX = 4;

export async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

export async function view(page) {
  return (await screen(page)).bench.scene.view;
}

export async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

export async function reachBench(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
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

export async function touch(cdp, type, points) {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
}

export async function doubleTap(cdp, point, gapMs) {
  const start = Date.now() / 1000;
  const send = (type, touchPoints, at) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints, timestamp: at });
  const down = [{ id: 0, x: point.x, y: point.y }];
  await send('touchStart', down, start);
  await send('touchEnd', [], start + 0.01);
  await send('touchStart', down, start + gapMs / 1000);
  await send('touchEnd', [], start + gapMs / 1000 + 0.01);
}

export async function swipe(cdp, from, dx, dy) {
  await touch(cdp, 'touchStart', [{ id: 0, x: from.x, y: from.y }]);
  for (let step = 1; step <= 12; step += 1) {
    const x = from.x + (dx * step) / 12;
    const y = from.y + (dy * step) / 12;
    await touch(cdp, 'touchMove', [{ id: 0, x, y }]);
  }
  await touch(cdp, 'touchEnd', []);
}

export async function pinch(cdp, centre, fromGap, toGap) {
  const points = (gap) => [
    { id: 0, x: centre.x - gap / 2, y: centre.y },
    { id: 1, x: centre.x + gap / 2, y: centre.y },
  ];
  await touch(cdp, 'touchStart', points(fromGap));
  for (let step = 1; step <= 10; step += 1) {
    await touch(cdp, 'touchMove', points(fromGap + ((toGap - fromGap) * step) / 10));
  }
  await touch(cdp, 'touchEnd', []);
}

export async function turnBench(page) {
  const cdp = await page.context().newCDPSession(page);
  await swipe(cdp, await emptyPoint(page), 150, 0);
  await expect.poll(async () => (await view(page)).changed).toBe(true);
  await page.waitForTimeout(400);
}
