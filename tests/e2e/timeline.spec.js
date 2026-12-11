import { test, expect } from '@playwright/test';
import { screen, expectStage } from './helpers/explore.js';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function boxOf(page, selector) {
  return page.locator(selector).evaluate((element) => {
    const { top, bottom, height } = element.getBoundingClientRect();
    return { top, bottom, height };
  });
}

async function sceneVisibility(page) {
  return page.locator('#app > #scene').evaluate((element) => getComputedStyle(element).visibility);
}

test('timeline: the home shows the chapter card with year, question and a new status', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await expect(page.locator('.timeline-year')).toHaveText('1900');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'new');
  await expect(page.locator('.timeline-question')).toBeVisible();
  await expect(page.locator('.timeline-question')).not.toBeEmpty();
  await expect(page.locator('.timeline-next')).toBeVisible();

  const card = await boxOf(page, '#chapter-entry');
  const qubit = await boxOf(page, '#qubit-entry');
  expect(card.bottom).toBeLessThanOrEqual(qubit.top);
  expect(card.height).toBeGreaterThanOrEqual(44);
  expectNoConsoleErrors(errors);
});

test('timeline: the canvas is hidden on the home and visible in the lab', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  expect(await sceneVisibility(page)).toBe('hidden');

  test.skip(await page.locator('#main-action').isHidden(), 'no orbital lab entry on this build');
  await page.tap('#main-action');
  await expect.poll(() => sceneVisibility(page)).toBe('visible');
  expectNoConsoleErrors(errors);
});

test('timeline: after a reload halfway the card resumes at the bench', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
  const card = page.locator('#chapter-entry');
  await expect(card).toHaveAttribute('data-status', 'resume');
  await expect(page.locator('.timeline-status')).toContainText('2');
  const steps = page.locator('.timeline-step');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toHaveClass(/\bdone\b/);
  await expect(steps.nth(1)).toHaveClass(/\bcurrent\b/);

  await page.tap('#chapter-entry');
  await expectStage(page, 'bench');
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  expectNoConsoleErrors(errors);
});
