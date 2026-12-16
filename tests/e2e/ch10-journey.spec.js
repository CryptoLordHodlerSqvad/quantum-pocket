import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { advance } from './helpers/explore.js';
import { expectStage, screen } from './helpers/game.js';
import {
  engineInPage,
  estimateTextInPage,
  expectedTextInPage,
  gapTextInPage,
  openChapter10,
  playToVerdict,
  predictWith,
  reachPrediction,
  settleStamp,
} from './helpers/ch10.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

async function expectLocalGap(page, depth, verdict) {
  await expect(page.locator('#chapter-gap')).toHaveText(await gapTextInPage(page, depth, verdict));
  await expect(page.locator('#ch10-estimate')).toHaveText(await estimateTextInPage(page, depth, 2048));
  await expect(page.locator('svg.chart-bell [data-curve="crack"]')).toHaveCount(1);
  await expect(page.locator('svg.chart-bell .chart-point')).toHaveCount(6);
}

async function expectEngineNumbers(page, state) {
  const engine = await engineInPage(page);
  expect(state.verdict.S).toBe(Number(engine.S.toFixed(4)));
  expect(state.verdict.error).toBe(Number(engine.error.toFixed(4)));
  expect(state.cracked).toBe(engine.cracked);
  expect(state.measured).toEqual(engine.measured);
}

for (const depth of DEPTHS) {
  test(`chapter 10 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter10(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'local', 'below');
    const state = await screen(page);
    expect(state.verdict).toMatchObject({ holds: false });
    await expectEngineNumbers(page, state);
    await expectLocalGap(page, depth, state.verdict);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="local"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'quantum', 'above');
    expect((await screen(page)).verdict).toMatchObject({ holds: true });
    const wonder = await expectedTextInPage(page, 'ch10.wonder', depth);
    await expect(page.locator('#chapter p', { hasText: wonder })).toBeVisible();
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect(await screen(page)).toMatchObject({
      explore: { a: 0, b: 67.5, S: 0, challenges: [] },
    });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 10 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter10(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'local');
  await expectNoAxeViolations(page);

  await predictWith(page, 'researcher', 'below');
  await expectStage(page, 'nature');
  await advance(page, 4510);
  await expect(page.locator('#ch10-pair')).toBeVisible();
  await expect(page.locator('#ch10-sides')).toBeVisible();
  await expectNoAxeViolations(page);
  await advance(page, 6560);
  expect(await screen(page)).toMatchObject({ pairs: 2048, stage: 'nature' });
  await advance(page, 700);
  await expectStage(page, 'verdict');
  const { verdict } = await screen(page);
  expect(verdict).toMatchObject({ holds: false });
  await expectLocalGap(page, 'researcher', verdict);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1982));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch10');
  expect(resumed.tried).toContain('local');
  await expect(page.locator('.chapter-card[data-hypothesis="local"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
