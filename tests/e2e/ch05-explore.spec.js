import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  engineInPage,
  expectedTextInPage,
  openChapter5,
  playToVerdict,
} from './helpers/ch05.js';
import { expectStage, screen } from './helpers/game.js';
import { waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function magnetsOf(page) {
  return (await screen(page)).explore.magnets;
}

test('chapter 5 explore: one to three magnets, the three challenges, kept after a reload', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter5(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await playToVerdict(page, 'explorer', 'bohr', 'two');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');

  await page.tap('[data-magnet="z"]');
  let explore = (await screen(page)).explore;
  expect(explore.magnets).toEqual(['z', 'z']);
  expect(explore.challenges).toEqual(['z-then-z']);
  expect(explore.splits.at(-1).plus).toBe(1);

  await page.tap('#ch05-remove');
  expect(await magnetsOf(page)).toEqual(['z']);
  await expect(page.locator('#ch05-remove')).toHaveAttribute('aria-disabled', 'true');

  await page.tap('[data-magnet="x"]');
  await page.tap('[data-magnet="z"]');
  explore = (await screen(page)).explore;
  expect(explore.magnets).toEqual(['z', 'x', 'z']);
  expect(explore.challenges).toEqual(['z-then-z', 'z-then-x', 'z-x-z']);
  const { half } = await engineInPage(page);
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch05.explore.last.z', 'explorer', { plus: half, minus: half }),
  );
  await expect(page.locator('[data-magnet="x"]')).toHaveAttribute('aria-disabled', 'true');

  await page.tap('[data-magnet="x"]', { force: true });
  expect(await magnetsOf(page)).toEqual(['z', 'x', 'z']);

  await expectNoAxeViolations(page);

  await page.reload();
  await waitForGame(page);
  await page.tap('#main-action');
  await expectStage(page, 'explore');
  expect((await screen(page)).explore.challenges).toEqual(['z-then-z', 'z-then-x', 'z-x-z']);
  expectNoConsoleErrors(errors);
});
