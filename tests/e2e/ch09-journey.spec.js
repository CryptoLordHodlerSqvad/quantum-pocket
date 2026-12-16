import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import {
  openChapter9,
  playFromPrediction,
  playToVerdict,
  reachPrediction,
  settleStamp,
  verdictTextsInPage,
} from './helpers/ch09.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

for (const depth of DEPTHS) {
  test(`chapter 9 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter9(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'electron', 'electron');
    const { verdict } = await screen(page);
    expect(verdict).toMatchObject({ holds: false, exitAbove: true });
    const electron = await verdictTextsInPage(page, depth, 'electron');
    await expect(page.locator('#chapter-gap')).toHaveText(electron.gap);
    await expect(page.locator('#ch09-momenta')).toHaveText(electron.momenta);
    await expect(page.locator('#ch09-readings li')).toHaveCount(3);
    await expect(page.locator('#ch09-chamber polyline[data-line="hypothesis"]')).toHaveCount(1);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="electron"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'positive', 'positive');
    expect((await screen(page)).verdict.holds).toBe(true);
    await expect(page.locator('.chapter-stamp')).toBeVisible();
    await expect(page.locator('#chapter-gap')).toHaveCount(0);
    const positive = await verdictTextsInPage(page, depth, 'positive');
    await expect(page.locator('#ch09-momenta')).toHaveText(positive.momenta);
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect(await screen(page)).toMatchObject({
      explore: { particle: 'positron', fieldGauss: 15000, momentum: 22.5, challenges: [], stops: false },
    });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expectNoAxeViolations(page);
    expectNoConsoleErrors(errors);
  });
}

test('chapter 9 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter9(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'proton');
  await expectNoAxeViolations(page);
  await playFromPrediction(page, 'researcher', null);
  const { verdict } = await screen(page);
  expect(verdict).toMatchObject({ holds: false });
  const proton = await verdictTextsInPage(page, 'researcher', 'proton');
  await expect(page.locator('#chapter-gap')).toHaveText(proton.gap);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1932));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch09');
  expect(resumed.tried).toContain('proton');
  await expect(page.locator('.chapter-card[data-hypothesis="proton"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
