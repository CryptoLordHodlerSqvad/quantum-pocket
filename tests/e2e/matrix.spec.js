import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import {
  expectActionInReach,
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import {
  expectBenchBudget,
  expectReopenAtBaseline,
  expectSceneBudget,
  memoryCounts,
} from './helpers/budgets.js';
import {
  matrixCases,
  matrixChapters,
  openChapter,
  playHypothesisRight,
} from './helpers/matrix.js';

const FULL = process.env.MATRIX === 'full';

function hypothesisCard(page, id) {
  return page.locator(`.chapter-card[data-hypothesis="${id}"]`);
}

async function expectPhoneStage(page) {
  await expectNoHorizontalScroll(page);
  await expectActionInReach(page);
  await expectTargetsAtLeast(page);
}

async function resumeAfterReload(page, chapter, id) {
  await page.reload();
  await waitForGame(page);
  const lang = await page.evaluate(() => document.documentElement.lang);
  await expect(page.locator('#main-action')).toHaveText(
    chapterAction(uiTexts(lang), 'action.resume', chapter.year),
  );
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  expect((await screen(page)).tried).toContain(id);
  await expect(hypothesisCard(page, id)).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
}

async function playRightPath(page, chapter, depth) {
  let resumed = false;
  for (const [index, { id }] of chapter.hypotheses.entries()) {
    const holds = await playHypothesisRight(page, chapter, depth, id);
    await expectPhoneStage(page);
    if (holds) {
      if (index === 0) {
        throw new Error(`${chapter.id}: the first hypothesis holds, no discarded verdict to resume from`);
      }
      return;
    }
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(hypothesisCard(page, id)).toHaveClass(/discarded/);
    if (!resumed) {
      await resumeAfterReload(page, chapter, id);
      resumed = true;
    }
  }
  throw new Error(`${chapter.id}: no hypothesis holds`);
}

for (const { chapter, depth } of matrixCases(matrixChapters(), FULL)) {
  test(`matrix ${chapter.id} at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter(page, chapter);
    const baseline = await memoryCounts(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expectBenchBudget(page, chapter);

    await playRightPath(page, chapter, depth);
    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    await expectPhoneStage(page);
    await expectSceneBudget(page);
    await expectReopenAtBaseline(page, baseline);
    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expectPhoneStage(page);
    expectNoConsoleErrors(errors);
  });
}
