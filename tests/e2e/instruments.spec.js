import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, waitForGame } from './helpers/game.js';
import { seedProgress, snapshotFor, textsOf } from './helpers/end-screen.js';
import { seedMet } from './helpers/met.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function openHome(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
}

async function boxOf(page, selector) {
  return page.locator(selector).evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });
}

test('instruments: first start hides both entries and has no labs row', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHome(page);
  await expect(page.locator('#home-labs')).toHaveCount(0);
  await expect(page.locator('#qubit-entry')).toBeHidden();
  await expect(page.locator('#lab-entry')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('instruments: chapter 5 finished puts the qubit entry between chapters 5 and 6', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, { version: 1, chapter: 'ch05', snapshot: snapshotFor('ch05') });
  await openHome(page);
  const qubit = page.locator('#qubit-entry');
  await expect(qubit).toBeVisible();
  const card = await boxOf(page, '#chapter-entry-ch05');
  const next = await boxOf(page, '#chapter-entry-ch06');
  const entry = await boxOf(page, '#qubit-entry');
  expect(entry.top).toBeGreaterThanOrEqual(card.bottom);
  expect(entry.top).toBeLessThan(next.top);
  const texts = await textsOf(page);
  await expect(page.locator('.timeline-met', { has: qubit }).locator('.timeline-met-label')).toHaveText(
    texts['timeline.met'],
  );
  await expect(page.locator('#lab-entry')).toBeHidden();

  await qubit.scrollIntoViewIfNeeded();
  await page.tap('#qubit-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('qubit');
  expectNoConsoleErrors(errors);
});

test('instruments: chapter 8 finished shows the lab entry below its card and opens the lab', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedMet(page);
  await openHome(page);
  const lab = page.locator('#lab-entry');
  await expect(lab).toBeVisible();
  const card = await boxOf(page, '#chapter-entry-ch08');
  const entry = await boxOf(page, '#lab-entry');
  expect(entry.top).toBeGreaterThanOrEqual(card.bottom);
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await lab.scrollIntoViewIfNeeded();
  await page.tap('#lab-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('lab');
  expectNoConsoleErrors(errors);
});

test('instruments: old progress with chapter 5 at history and no finished flag shows the qubit entry', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, {
    version: 1,
    chapter: 'ch05',
    snapshot: { stage: 'history', hypothesis: 'bohr', prediction: null, tried: [], temperature: null, challenges: [] },
  });
  await openHome(page);
  await expect(page.locator('#qubit-entry')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('instruments: replaying chapter 5 keeps the qubit entry visible', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, { version: 1, chapter: 'ch05', snapshot: snapshotFor('ch05', { stage: 'read' }) });
  await openHome(page);
  await expect(page.locator('#qubit-entry')).toBeVisible();
  expectNoConsoleErrors(errors);
});
