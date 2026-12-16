import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { advance } from './helpers/explore.js';
import { expectStage, screen } from './helpers/game.js';
import {
  engineInPage,
  estimateTextInPage,
  expectedTextInPage,
  gapTextInPage,
  openChapter11,
  playToVerdict,
  reachPrediction,
  settleStamp,
} from './helpers/ch11.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

const round4 = (value) => Number(value.toFixed(4));

async function expectEinsteinGap(page, depth, verdict) {
  await expect(page.locator('#chapter-gap')).toHaveText(await gapTextInPage(page, depth, verdict));
}

for (const depth of DEPTHS) {
  test(`chapter 11 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter11(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'einstein', 'full');
    const state = await screen(page);
    expect(state.verdict).toMatchObject({ holds: false });
    const engine = await engineInPage(page);
    expect(state.verdict.V).toBe(round4(engine.V));
    expect(state.verdict.error).toBe(round4(engine.error));
    expect(state.totals).toEqual(engine.totals);
    expect(state.measured).toEqual(engine.measured);
    await expectEinsteinGap(page, depth, state.verdict);
    await expect(page.locator('#ch11-estimate')).toHaveText(await estimateTextInPage(page, depth));
    await expect(page.locator('svg.chart-clicks [data-curve="trace-1"]')).toHaveCount(1);
    await expect(page.locator('svg.chart-clicks [data-curve="trace-2"]')).toHaveCount(1);
    await expect(page.locator('#ch11-electrons')).toHaveCount(0);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="einstein"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'woottersZurek', 'shrinks');
    expect((await screen(page)).verdict).toMatchObject({ holds: true });
    await expect(page.getByText(await expectedTextInPage(page, 'ch11.wonder', depth), { exact: true })).toBeVisible();
    await expect(page.locator('#ch11-electrons')).toBeVisible();
    await expect(page.locator('[data-count="10"]')).toHaveAttribute('aria-pressed', 'true');
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect(await screen(page)).toMatchObject({
      explore: { angle: 0, V: 1, D: 0, L: 0.5, challenges: [] },
    });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 11 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter11(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'einstein');
  await expectNoAxeViolations(page);

  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await advance(page, 4510);
  expect(await screen(page)).toMatchObject({ photons: 10 });
  await expect(page.locator('#ch11-clicks')).toBeVisible();
  await expect(page.locator('#chapter-count')).toHaveText(
    await expectedTextInPage(page, 'ch11.photons', 'researcher', { count: 10 }),
  );
  await expectNoAxeViolations(page);
  await advance(page, 6530);
  expect(await screen(page)).toMatchObject({ photons: 1920, stage: 'nature' });
  await advance(page, 700);
  await expectStage(page, 'verdict');
  const { verdict } = await screen(page);
  expect(verdict).toMatchObject({ holds: false });
  await expectEinsteinGap(page, 'researcher', verdict);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1986));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch11');
  expect(resumed.tried).toContain('einstein');
  await expect(page.locator('.chapter-card[data-hypothesis="einstein"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
