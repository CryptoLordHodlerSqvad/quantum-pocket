import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';
import { seedMet } from './helpers/met.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

function comingCount() {
  const { chapters } = JSON.parse(readFileSync(new URL('../../data/chapters/index.json', import.meta.url), 'utf8'));
  return chapters.filter((chapter) => chapter.coming === true).length;
}

async function boxOf(page, selector) {
  return page.locator(selector).evaluate((element) => {
    const { top, bottom, height } = element.getBoundingClientRect();
    return { top, bottom, height };
  });
}

async function sceneVisibility(page) {
  return page.locator('#app > #scene').evaluate((element) => getComputedStyle(element).display);
}

test('timeline: the home shows the chapter card with year, question and a new status', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await expect(page.locator('.timeline-year').first()).toHaveText('1900');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'new');
  await expect(page.locator('#chapter-entry .timeline-question')).toBeVisible();
  await expect(page.locator('#chapter-entry .timeline-question')).not.toBeEmpty();
  await expect(page.locator('.timeline-next')).toHaveCount(comingCount());

  await expect(page.locator('#qubit-entry')).toBeHidden();
  const card = await boxOf(page, '#chapter-entry');
  expect(card.height).toBeGreaterThanOrEqual(44);
  expectNoConsoleErrors(errors);
});

test('timeline: the canvas is hidden on the home and visible in the lab', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedMet(page);
  await page.goto('./?seed=7');
  expect(await sceneVisibility(page)).toBe('none');

  test.skip((await page.locator('#lab-entry').count()) === 0, 'no orbital lab entry on this build');
  await page.locator('#lab-entry').scrollIntoViewIfNeeded();
  await page.tap('#lab-entry');
  await expect.poll(() => sceneVisibility(page)).not.toBe('none');
  expectNoConsoleErrors(errors);
});

test('timeline: after a reload halfway the card resumes at the bench', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
  const card = page.locator('#chapter-entry');
  await expect(card).toHaveAttribute('data-status', 'resume');
  await expect(page.locator('#chapter-entry .timeline-status')).toContainText('2');
  const steps = page.locator('#chapter-entry .timeline-step');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toHaveClass(/\bdone\b/);
  await expect(steps.nth(1)).toHaveClass(/\bcurrent\b/);

  await page.tap('#chapter-entry');
  await expectStage(page, 'bench');
  await expect.poll(async () => (await screen(page)).bench.slots.source).toBe('cavity');
  expectNoConsoleErrors(errors);
});
