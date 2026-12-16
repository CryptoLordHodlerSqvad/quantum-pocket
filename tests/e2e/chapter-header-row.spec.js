import { test, expect } from './helpers/cards-test.js';
import { waitForGame, screen } from './helpers/game.js';
import { setTextScale, expectNoHorizontalScroll } from './helpers/page-checks.js';

test.use({ hasTouch: true });

async function openChapterTwo(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch02')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

async function boxesOf(page) {
  return page.evaluate(() => {
    const step = document.querySelector('.chapter-bar #chapter-step');
    const depth = document.querySelector('.chapter-bar #depth-label');
    const stepBox = step.getBoundingClientRect();
    const depthBox = depth.getBoundingClientRect();
    return {
      step: { top: stepBox.top, bottom: stepBox.bottom, height: stepBox.height },
      depth: { top: depthBox.top, bottom: depthBox.bottom, height: depthBox.height },
      lineHeight: parseFloat(getComputedStyle(step).lineHeight),
    };
  });
}

test.describe('chapter bar row', () => {
  test('at normal text the step and the depth button share one row', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openChapterTwo(page);
    const { step, depth } = await boxesOf(page);
    expect(step.top).toBeLessThan(depth.bottom);
    expect(depth.top).toBeLessThan(step.bottom);
  });

  test('at 320 px and 200 % text the depth button moves to the next row and the step stays at most two lines', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openChapterTwo(page);
    await setTextScale(page, 2);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const { step, depth, lineHeight } = await boxesOf(page);
    expect(depth.top).toBeGreaterThanOrEqual(step.bottom - 1);
    expect(step.height / lineHeight).toBeLessThanOrEqual(2.5);
    await expectNoHorizontalScroll(page);
    expect(depth.height).toBeGreaterThanOrEqual(44);
  });
});
