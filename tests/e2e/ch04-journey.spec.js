import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import {
  expectedTextInPage,
  openChapter4,
  playFromPrediction,
  playToVerdict,
  reachPrediction,
  settleStamp,
} from './helpers/ch04.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

async function expectedLines(page) {
  return page.evaluate(async () => {
    const { kind } = await import(new URL('src/chapters/ch04.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch04.json', document.baseURI))).json();
    return [...new Set(kind.points(chapter, 7).map(({ n }) => n))].sort((a, b) => a - b);
  });
}

for (const depth of DEPTHS) {
  test(`chapter 4 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapter4(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await playToVerdict(page, depth, 'classical', 'rainbow');
    const classical = (await screen(page)).verdict;
    expect(classical).toMatchObject({ holds: false, count: 60 });
    await expect(page.locator('#chapter-gap')).toHaveText(
      await expectedTextInPage(page, 'ch04.gap', depth, { count: classical.count, lines: classical.lines }),
    );
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="classical"]')).toHaveClass(/discarded/);

    await playToVerdict(page, depth, 'bohr', 'lines');
    const bohr = await screen(page);
    expect(bohr.verdict.holds).toBe(true);
    expect(bohr.lines).toEqual(await expectedLines(page));
    await settleStamp(page);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect((await screen(page)).explore).toMatchObject({ series: 'balmer', upper: 3 });
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 4 at the researcher depth resumes after a reload, with reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = trackConsoleErrors(page);

  await openChapter4(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await reachPrediction(page, 'classical');
  await expectNoAxeViolations(page);
  await playFromPrediction(page, 'researcher', 'rainbow');
  const { verdict } = await screen(page);
  await expect(page.locator('#chapter-gap')).toHaveText(
    await expectedTextInPage(page, 'ch04.gap', 'researcher', { count: verdict.count, lines: verdict.lines }),
  );
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1913));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch04');
  expect(resumed.tried).toContain('classical');
  await expect(page.locator('.chapter-card[data-hypothesis="classical"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
