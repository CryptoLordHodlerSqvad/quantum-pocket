import { test, expect } from '@playwright/test';
import { expectFluid } from './helpers/fluid.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';
import { advance } from './helpers/explore.js';
import { advanceToVerdict, openExplore, openNature, seedSnapshot } from './helpers/plate.js';

test.use({ viewport: { width: 390, height: 700 }, hasTouch: true });

// WebKit reports this when the test resizes faster than a frame: #453
const RESIZE_OBSERVER_DEFERRAL = 'ResizeObserver loop completed with undelivered notifications.';

const box = (page, selector) =>
  page.locator(selector).evaluate((element) => element.getBoundingClientRect().toJSON());

test('chapter 1 from the home to the bench', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await expectFluid(page);

  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await expectFluid(page);

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  await expectFluid(page);
  await page.tap('#notebook-close');

  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await expectFluid(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('#depth-panel')).toBeHidden();

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFluid(page);

  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFluid(page);
  expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
});

test('chapter 1 predict', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedSnapshot(page, 'ch01', 'predict');
  await page.goto('./?seed=7');
  await waitForGame(page);
  await advance(page, 0);
  if ((await screen(page)).screen !== 'chapter') await page.tap('#main-action');
  await expectStage(page, 'predict');
  await expectFluid(page);
  expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
});

test('chapter 1 nature and verdict', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNature(page, 'ch01');
  await expectFluid(page);
  await advanceToVerdict(page);
  await expectFluid(page);
  expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
});

test('chapter 1 Explore and How it went', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openExplore(page, 'ch01');
  await expectFluid(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectFluid(page);
  expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
});

test.describe('notch', () => {
  test('a notch keeps the top bar, the notebook and the action clear', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'safe-area override is a Chromium CDP command');
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 844, height: 390 });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 47, right: 47, bottom: 21 } });
    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.tap('#chapter-entry');
    await expectStage(page, 'read');

    for (const selector of ['#chapter-back', '#notebook-open', '#chapter-action']) {
      const rect = await box(page, selector);
      expect(rect.left).toBeGreaterThanOrEqual(47);
      expect(rect.right).toBeLessThanOrEqual(844 - 47);
    }
    expect((await box(page, '#chapter-action')).bottom).toBeLessThanOrEqual(390 - 21);

    await page.tap('#notebook-open');
    await expect(page.locator('#notebook-panel')).toBeVisible();
    const panel = await page
      .locator('#notebook-panel button:visible, #notebook-title')
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().toJSON()));
    for (const rect of panel) {
      expect(rect.left).toBeGreaterThanOrEqual(47);
      expect(rect.right).toBeLessThanOrEqual(844 - 47);
    }
    expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
  });

  test('a portrait notch keeps the back button and the action clear', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'safe-area override is a Chromium CDP command');
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } });
    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.tap('#chapter-entry');
    await expectStage(page, 'read');
    expect((await box(page, '#chapter-back')).top).toBeGreaterThanOrEqual(47);
    expect((await box(page, '#chapter-action')).bottom).toBeLessThanOrEqual(844 - 34);
    expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
  });
});
