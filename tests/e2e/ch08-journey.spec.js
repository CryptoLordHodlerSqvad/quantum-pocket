import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { settleStamp } from './helpers/ch04.js';
import {
  engineBeyond,
  expectedTextInPage,
  gapParams,
  openChapter8,
  playFromPrediction,
  playToVerdict,
  reachPrediction,
} from './helpers/ch08.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

async function expectGap(page, key, depth, verdict) {
  await expect(page.locator('#chapter-gap')).toHaveText(
    await expectedTextInPage(page, key, depth, await gapParams(page, verdict)),
  );
}

async function countRadiiBelow(page, limit) {
  return page.evaluate(async (limit) => {
    const { measure } = await import(new URL('src/chapters/ch08.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch08.json', document.baseURI))).json();
    return measure(chapter, 7).filter((r) => r < limit).length;
  }, limit);
}

for (const depth of DEPTHS) {
  test(`chapter 8 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(240000);
    const errors = trackConsoleErrors(page);

    await openChapter8(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'ring', 'ring');
    const ring = (await screen(page)).verdict;
    expect(ring).toMatchObject({ holds: false, count: 100 });
    expect(ring.beyond).toBe(await engineBeyond(page));
    await expectGap(page, 'ch08.gap.ring', depth, ring);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="ring"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'charge', 'smear');
    const charge = (await screen(page)).verdict;
    expect(charge).toMatchObject({ holds: false });
    await expectGap(page, 'ch08.gap.charge', depth, charge);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'dots', 'dots');
    const dots = (await screen(page)).verdict;
    expect(dots).toMatchObject({ holds: true, expected: 68 });
    await expect(page.locator('#ch08-expected')).toHaveText(
      await expectedTextInPage(page, 'ch08.expected', depth, { expected: 68, count: 100, radius: 53 }),
    );
    await expect(page.locator('#ch08-modern')).toBeVisible();
    await expect(page.locator('svg.chart-distance .chart-point')).toHaveCount(
      await countRadiiBelow(page, 400),
    );
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect((await screen(page)).explore).toMatchObject({ n: 1, l: 0, m: 0 });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 8 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter8(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'ring');
  await expectNoAxeViolations(page);
  await playFromPrediction(page, 'researcher', 'ring');
  const { verdict } = await screen(page);
  expect(verdict.holds).toBe(false);
  await expectGap(page, 'ch08.gap.ring', 'researcher', verdict);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1926));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch08');
  expect(resumed.tried).toContain('ring');
  await expect(page.locator('.chapter-card[data-hypothesis="ring"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
