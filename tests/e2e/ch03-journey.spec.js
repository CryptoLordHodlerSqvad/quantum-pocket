import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { advance } from './helpers/explore.js';
import { expectStage, screen } from './helpers/game.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import {
  assembleBench,
  engineInPage,
  gapInPage,
  openChapterFromHome,
  predictWith,
  setRange,
} from './helpers/ch03.js';

const DEPTHS = ['explorer', 'enthusiast'];
const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch03.json', import.meta.url), 'utf8'));

for (const depth of DEPTHS) {
  test(`chapter 3 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapterFromHome(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await page.tap('.chapter-card[data-hypothesis="thomson"] button:not(.term)');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(false);
    await assembleBench(page);
    await page.tap('#chapter-action');
    await expectStage(page, 'predict');
    await predictWith(page, depth, 'small');
    await expectStage(page, 'nature');

    await advance(page, 1000);
    expect(await screen(page)).toMatchObject({ points: 3, total: 1000000, back: 0 });
    await advance(page, 60000);
    await expectStage(page, 'verdict');
    const engine = await engineInPage(page, 'thomson');
    const state = await screen(page);
    expect(state.verdict).toMatchObject({ holds: false, count: engine.verdict.count });
    expect(engine.verdict.count).toBeGreaterThan(0);
    expect(state.measured).toEqual(engine.measured);
    expect(state.back).toBe(engine.verdict.count);
    await expect(page.locator('#ch03-tracks .ch03-track.back')).toHaveCount(engine.verdict.count);
    await expect(page.locator('#chapter-gap')).toHaveText(await gapInPage(page, engine.verdict, depth));

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="thomson"]')).toHaveClass(/discarded/);

    await page.tap('.chapter-card[data-hypothesis="rutherford"] button:not(.term)');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(true);
    await page.tap('#chapter-action');
    await expectStage(page, 'nature');
    expect((await screen(page)).prediction).not.toBeNull();

    await advance(page, 60000);
    await expectStage(page, 'verdict');
    expect((await screen(page)).verdict.holds).toBe(true);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect((await screen(page)).explore).toMatchObject({ metal: 'gold', energy: 7.7, angle: 45 });
    await setRange(page, '#explore-angle', chapter.explore.angle.values.indexOf(105));
    await expect.poll(async () => (await screen(page)).explore.challenges).toEqual(
      expect.arrayContaining(['back', 'thousandth']),
    );
    await page.tap('[data-metal="copper"]');
    await setRange(page, '#explore-energy', 3.8);
    await expect.poll(async () => (await screen(page)).explore.challenges).toContain('slower');
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 3 at the researcher depth resumes halfway after a reload', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);

  await openChapterFromHome(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="thomson"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await advance(page, 60000);
  await expectStage(page, 'verdict');
  const engine = await engineInPage(page, 'thomson');
  await expect(page.locator('#chapter-gap')).toHaveText(
    await gapInPage(page, engine.verdict, 'researcher'),
  );
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(
    chapterAction(ui, 'action.resume', chapter.year),
  );
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch03');
  expect(resumed.tried).toContain('thomson');
  await expect(page.locator('.chapter-card[data-hypothesis="thomson"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('chapter 3 nature under reduced motion', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await openChapterFromHome(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="rutherford"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await predictWith(page, 'explorer', 'back');
  await expectStage(page, 'nature');

  await advance(page, 1000);
  await expect(page.locator('#ch03-live')).toHaveAttribute('aria-live', 'polite');
  await advance(page, 60000);
  await expectStage(page, 'verdict');
  const animation = await page
    .locator('#ch03-tracks .ch03-track.back')
    .first()
    .evaluate((node) => getComputedStyle(node).animationName);
  expect(animation).toBe('none');
  expectNoConsoleErrors(errors);
});
