import { test, expect } from './helpers/cards-test.js';
import { expectFluid, SOME_SIZES } from './helpers/fluid.js';
import {
  expectNoConsoleErrors,
  expectNoErrorsBesideOneDeferral,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';
import { advance } from './helpers/explore.js';
import { CHAPTERS, openExplore, openNature, seedSnapshot } from './helpers/plate.js';
import { seedMet } from './helpers/met.js';

test.use({ viewport: { width: 390, height: 700 }, hasTouch: true });

const LATER = CHAPTERS.filter((id) => id >= 'ch02' && id <= 'ch11');

for (const id of LATER) {
  test(`Explore of ${id} reflows`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openExplore(page, id);
    await expectFluid(page, SOME_SIZES);
    expectNoConsoleErrors(errors);
  });
}

test('chapter 2 Nature reflows', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNature(page, 'ch02');
  await expectFluid(page, SOME_SIZES);
  expectNoConsoleErrors(errors);
});

test('chapter 6 bench shows whole names', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedSnapshot(page, 'ch06', 'bench');
  await page.goto('./?seed=7');
  await waitForGame(page);
  await advance(page, 0);
  if ((await screen(page)).screen !== 'chapter') await page.tap('#main-action');
  await expectStage(page, 'bench');
  await expectFluid(page, SOME_SIZES);
  expectNoConsoleErrors(errors);
});

test('the lab reflows', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedMet(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.locator('#lab-entry').scrollIntoViewIfNeeded();
  await page.tap('#lab-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('lab');
  await expectFluid(page, SOME_SIZES);
  expectNoErrorsBesideOneDeferral(errors);
});
