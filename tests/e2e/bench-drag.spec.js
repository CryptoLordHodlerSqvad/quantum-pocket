import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function reachBench(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
}

async function centre(page, selector) {
  await page.locator(selector).evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
  const box = await page.locator(selector).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function pointsOnLine(from, to, steps) {
  return Array.from({ length: steps }, (_, index) => {
    const t = (index + 1) / steps;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  });
}

async function press(page, browserName, from, holdMs, to) {
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [from],
    });
    if (holdMs > 0) await page.waitForTimeout(holdMs);
    for (const point of pointsOnLine(from, to, 10)) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
    }
    return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  if (holdMs > 0) await page.waitForTimeout(holdMs);
  await page.mouse.move(to.x, to.y, { steps: 10 });
  return () => page.mouse.up();
}

async function drag(page, browserName, from, to, holdMs) {
  const release = await press(page, browserName, from, holdMs, to);
  await release();
}

test('bench drag: a long drag of the cavity onto the source place mounts it', async ({
  page,
  browserName,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavity = await centre(page, '[data-instrument="cavity"]');
  await drag(page, browserName, cavity, await centre(page, '[data-slot="source"]'), 450);
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  expect((await screen(page)).bench.selected).toBeNull();
  expectNoConsoleErrors(errors);
});

test('bench drag: a quick swipe away from the cavity changes nothing', async ({
  page,
  browserName,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const from = await centre(page, '[data-instrument="cavity"]');
  await drag(page, browserName, from, { x: from.x, y: from.y - 200 }, 0);
  const state = await screen(page);
  expect(state.bench.slots).toEqual({});
  expect(state.bench.selected).toBeNull();
  expectNoConsoleErrors(errors);
});

test('bench drag: dropping the cavity on the detector place or the drawer title does not mount it', async ({
  page,
  browserName,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavity = await centre(page, '[data-instrument="cavity"]');
  await drag(page, browserName, cavity, await centre(page, '[data-slot="detector"]'), 450);
  await expect.poll(async () => (await screen(page)).bench.selected).toBe('cavity');
  expect((await screen(page)).bench.slots).toEqual({});

  await page.tap('[data-instrument="cavity"]');
  await drag(page, browserName, cavity, await centre(page, '.bench-drawer-title'), 450);
  await expect.poll(async () => (await screen(page)).bench.selected).toBe('cavity');
  expect((await screen(page)).bench.slots).toEqual({});
  expectNoConsoleErrors(errors);
});

test('bench drag: a held drag shows the ghost over the lit source place until release', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'held touch drag is dispatched through the Chromium CDP');
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavity = await centre(page, '[data-instrument="cavity"]');
  await page.tap('[data-instrument="cavity"]');
  const tapped = await page.locator('#bench-rail').ariaSnapshot();
  await page.tap('[data-instrument="cavity"]');

  const source = await centre(page, '[data-slot="source"]');
  const release = await press(page, browserName, cavity, 450, source);
  const ghost = page.locator('.bench-ghost');
  await expect(ghost).toBeVisible();
  await expect(ghost).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[data-slot="source"]')).toHaveClass(/over/);
  expect(await page.locator('#bench-rail').ariaSnapshot()).toBe(tapped);

  await release();
  await expect(ghost).toHaveCount(0);
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  expectNoConsoleErrors(errors);
});

test('bench drag: a tap on the source place after a drop takes the cavity out', async ({
  page,
  browserName,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavity = await centre(page, '[data-instrument="cavity"]');
  await drag(page, browserName, cavity, await centre(page, '[data-slot="source"]'), 450);
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  await page.tap('[data-slot="source"]');
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBeUndefined();
  expectNoConsoleErrors(errors);
});

test.describe('bench drag without WebGL', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(type, ...rest) {
        if (/webgl/.test(type)) return null;
        return original.call(this, type, ...rest);
      };
    });
  });

  test('bench drag without WebGL: a long drag of the cavity onto the source place mounts it', async ({
    page,
    browserName,
  }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('./?seed=7');
    await reachBench(page);

    const cavity = await centre(page, '[data-instrument="cavity"]');
    await drag(page, browserName, cavity, await centre(page, '[data-slot="source"]'), 450);
    await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
    const remaining = errors.filter((text) => !text.includes('Error creating WebGL context'));
    expect(remaining).toEqual([]);
  });
});
