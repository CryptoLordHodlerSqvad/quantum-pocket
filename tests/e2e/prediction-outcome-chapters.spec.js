import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import {
  assembleRightBench,
  matrixChapters,
  openChapter,
  runNature,
} from './helpers/matrix.js';
import { engineMeasured, expectStampBeforeOutcome, outcomeTextInPage } from './helpers/outcome.js';

const CHAPTERS = matrixChapters().filter((chapter) => /^ch0[2-9]$/.test(chapter.id));
const WITH_ERROR_BAR = new Set(['ch03', 'ch08']);
const TOLERANCE = 1e-9;

function numericDepth(chapter) {
  return Number(chapter.id.slice(2)) % 2 === 0 ? 'enthusiast' : 'researcher';
}

async function predictFirstHypothesis(page, chapter, depth, hypothesisId) {
  if (depth !== 'explorer') {
    await page.tap('#predict-lock');
    return;
  }
  const choice = chapter.prediction.choices.find((item) => item.hypothesis === hypothesisId);
  await page.tap(`[data-choice="${choice.id}"]`);
}

function expectNumberOutcome(chapter, outcome, prediction) {
  const digits = chapter.prediction.axis.decimals ?? 2;
  const round = (value) => Number(value.toFixed(digits));
  expect(outcome.kind).toBe('number');
  expect(outcome.predicted).toBe(round(prediction));
  expect(Number.isFinite(outcome.measured)).toBe(true);
  if (WITH_ERROR_BAR.has(chapter.id)) {
    expect(outcome.error).toBeGreaterThanOrEqual(0);
    expect(outcome.within).toBe(Math.abs(outcome.predicted - outcome.measured) <= outcome.error + TOLERANCE);
  } else {
    expect(outcome.error).toBeNull();
    expect(outcome.within).toBeNull();
  }
  return round;
}

for (const chapter of CHAPTERS) {
  for (const depth of ['explorer', numericDepth(chapter)]) {
    test(`${chapter.id} prediction outcome at the ${depth} depth`, async ({ page }) => {
      test.setTimeout(120000);
      const errors = trackConsoleErrors(page);
      const firstId = chapter.hypotheses[0].id;

      await openChapter(page, chapter);
      await page.tap(`[data-depth="${depth}"]`);
      await page.tap('#chapter-action');
      await expectStage(page, 'hypotheses');
      await page.tap(`.chapter-card[data-hypothesis="${firstId}"] button:not(.term)`);
      await expectStage(page, 'bench');
      await assembleRightBench(page, chapter);
      await page.tap('#chapter-action');
      await predictFirstHypothesis(page, chapter, depth, firstId);
      await expectStage(page, 'nature');
      const { prediction } = await screen(page);
      await runNature(page);

      const { verdict } = await screen(page);
      const { outcome } = verdict;
      if (depth === 'explorer') {
        expect(outcome).toEqual({ kind: 'choice', hypothesis: firstId, agrees: verdict.holds });
      } else {
        const round = expectNumberOutcome(chapter, outcome, prediction);
        const engine = await engineMeasured(page, chapter);
        if (engine !== null) expect(outcome.measured).toBe(round(engine));
      }

      await expect(page.locator('#chapter-outcome')).toBeVisible();
      await expectStampBeforeOutcome(page);
      await expect(page.locator('#chapter-outcome')).toHaveText(
        await outcomeTextInPage(page, chapter, depth, outcome),
      );
      expectNoConsoleErrors(errors);
    });
  }
}
