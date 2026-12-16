import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { settleStamp } from './helpers/ch04.js';
import {
  enginePeak,
  expectedTextInPage,
  gapParams,
  openChapter6,
  playFromPrediction,
  playToVerdict,
  reachPrediction,
} from './helpers/ch06.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

async function expectGap(page, depth, verdict) {
  await expect(page.locator('#chapter-gap')).toHaveText(
    await expectedTextInPage(page, 'ch06.gap', depth, await gapParams(page, verdict)),
  );
}

for (const depth of DEPTHS) {
  test(`chapter 6 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter6(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'thomson', 'same');
    const thomson = (await screen(page)).verdict;
    expect(thomson).toMatchObject({ holds: false });
    expect(thomson.peak).toBe(await enginePeak(page, 90));
    await expectGap(page, depth, thomson);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="thomson"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'compton', 'longer');
    const compton = (await screen(page)).verdict;
    expect(compton.holds).toBe(true);
    await expect(page.locator('#ch06-unshifted')).toBeVisible();
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect((await screen(page)).explore).toMatchObject({ target: 'graphite', angle: 45 });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 6 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter6(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'thomson');
  await expectNoAxeViolations(page);
  await playFromPrediction(page, 'researcher', 'same');
  const { verdict } = await screen(page);
  expect(verdict.holds).toBe(false);
  await expectGap(page, 'researcher', verdict);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1923));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch06');
  expect(resumed.tried).toContain('thomson');
  await expect(page.locator('.chapter-card[data-hypothesis="thomson"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
