import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import {
  engineInPage,
  expectedTextInPage,
  openChapter7,
  peaksTextInPage,
  playFromPrediction,
  playToVerdict,
  reachPrediction,
  settleStamp,
} from './helpers/ch07.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

async function expectTransparentGap(page, depth, verdict) {
  await expect(page.locator('#chapter-gap')).toHaveText(
    await expectedTextInPage(page, 'ch07.gap', depth, { moved: verdict.moved }),
  );
  await expect(page.locator('#ch07-peaks')).toHaveText(await peaksTextInPage(page, depth));
  await expect(page.locator('#ch07-scans li')).toHaveCount(3);
}

for (const depth of DEPTHS) {
  test(`chapter 7 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter7(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'transparent', 'fixed');
    const { verdict } = await screen(page);
    expect(verdict).toMatchObject({ holds: false });
    const { peaks, moved } = await engineInPage(page);
    expect(verdict.peaks).toEqual(peaks);
    expect(verdict.moved).toBe(moved);
    await expectTransparentGap(page, depth, verdict);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="transparent"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'debroglie', 'moves');
    expect((await screen(page)).verdict.holds).toBe(true);
    await expect(page.locator('#ch07-voltage')).toBeVisible();
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect(await screen(page)).toMatchObject({
      explore: { voltage: 54, sigmaNm: 1, challenges: [], hits: 300 },
    });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expectNoAxeViolations(page);
    expectNoConsoleErrors(errors);
  });
}

test('chapter 7 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter7(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'transparent');
  await expectNoAxeViolations(page);
  await playFromPrediction(page, 'researcher', 'fixed');
  const { verdict } = await screen(page);
  expect(verdict).toMatchObject({ holds: false });
  await expectTransparentGap(page, 'researcher', verdict);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1927));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch07');
  expect(resumed.tried).toContain('transparent');
  await expect(page.locator('.chapter-card[data-hypothesis="transparent"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
