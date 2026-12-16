import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import {
  engineInPage,
  expectedTextInPage,
  openChapter5,
  playFromPrediction,
  playToVerdict,
  reachPrediction,
  settleStamp,
} from './helpers/ch05.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

for (const depth of DEPTHS) {
  test(`chapter 5 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter5(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'classical', 'band');
    const classical = (await screen(page)).verdict;
    expect(classical).toMatchObject({ holds: false, count: 240 });
    expect(classical.upper + classical.lower).toBe(240);
    await expect(page.locator('#chapter-gap')).toHaveText(
      await expectedTextInPage(page, 'ch05.gap', depth, {
        count: classical.count,
        upper: classical.upper,
        lower: classical.lower,
      }),
    );
    const { upper, separation, half } = await engineInPage(page);
    await expect(page.locator('#ch05-separation')).toHaveText(
      await expectedTextInPage(page, 'ch05.separation', depth, { value: separation }),
    );
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="classical"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'bohr', 'two');
    const bohr = await screen(page);
    expect(bohr.verdict.holds).toBe(true);
    expect(bohr.upper).toBe(upper);
    await expect(page.locator('svg.chart-silver.developed')).toHaveCount(1);
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect((await screen(page)).explore.magnets).toEqual(['z']);
    await expectNoAxeViolations(page);

    await page.tap('[data-magnet="x"]');
    const explored = (await screen(page)).explore;
    expect(explored.magnets).toEqual(['z', 'x']);
    expect(explored.challenges).toContain('z-then-x');
    await expect(page.locator('#explore-value')).toHaveText(
      await expectedTextInPage(page, 'ch05.explore.last.x', depth, { plus: half, minus: half }),
    );

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expect(page.locator('article.chapter-epilogue p').first()).toHaveText(
      await expectedTextInPage(page, 'ch05.epilogue', depth),
    );
    await expectNoAxeViolations(page);
    expectNoConsoleErrors(errors);
  });
}

test('chapter 5 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter5(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'classical');
  await expectNoAxeViolations(page);
  await playFromPrediction(page, 'researcher', 'band');
  const { verdict } = await screen(page);
  await expect(page.locator('#chapter-gap')).toHaveText(
    await expectedTextInPage(page, 'ch05.gap', 'researcher', {
      count: verdict.count,
      upper: verdict.upper,
      lower: verdict.lower,
    }),
  );
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1922));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch05');
  expect(resumed.tried).toContain('classical');
  await expect(page.locator('.chapter-card[data-hypothesis="classical"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
