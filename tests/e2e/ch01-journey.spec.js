import { test, expect } from './helpers/cards-test.js';
import { DEPTHS } from '../../src/i18n/t.js';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import {
  chapterAction,
  chapterTexts,
  exportProgress,
  expectedGapInPage,
  importProgress,
  playHypothesis,
  predict,
  uiTexts,
  waitForGame,
} from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';
import { shown } from './helpers/terms.js';

const TEST_FILE = 'progress.json';

for (const depth of DEPTHS) {
  test(`chapter 1 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);

    await page.goto('./?seed=7');
    await waitForGame(page);
    const lang = await page.evaluate(() => document.documentElement.lang);
    const texts = chapterTexts(lang);
    const ui = uiTexts(lang);

    await page.tap('#chapter-entry');
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
    await expectStage(page, 'read');
    await expect(page.locator('.depth-card')).toHaveCount(3);
    await page.tap(`[data-depth="${depth}"]`);
    await expect(page.locator('#chapter-intro')).toHaveText(shown(texts['ch01.intro'][depth]));

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wien"] p').first()).toContainText(
      shown(texts['ch01.hypothesis.wien'][depth].split('{')[0]),
    );

    expect((await screen(page)).bench.ready).toBe(false);
    await playHypothesis(page, depth, 'wien', 'flat');
    expect((await screen(page)).verdict.holds).toBe(false);
    await expect(page.locator('.chapter-stamp').first()).toBeVisible();
    await expect(page.locator('#chapter-gap')).toHaveText(
      await expectedGapInPage(page, lang, 'wien', 7),
    );

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);

    await page.reload();
    await waitForGame(page);
    await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1900));
    await page.tap('#main-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);
    const resumed = await screen(page);
    expect(resumed.tried).toContain('wien');
    await expect(page.locator('.depth-card')).toHaveCount(0);
    await expect(page.locator('.chapter-card[data-hypothesis="planck"] p').first()).toContainText(
      shown(texts['ch01.hypothesis.planck'][depth].split('{')[0]),
    );

    await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(true);
    await assembleBench(page);
    await predict(page, depth, 'line');
    await expectStage(page, 'nature');
    await advance(page, 20000);
    await expectStage(page, 'verdict');
    expect((await screen(page)).verdict.holds).toBe(true);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expect(page.locator('#chapter-action')).toHaveText(ui['action.forward']);

    const file = test.info().outputPath(TEST_FILE);
    await exportProgress(page, file);

    await page.tap('#chapter-replay');
    await expectStage(page, 'read');
    expect((await screen(page)).tried).toEqual([]);

    await importProgress(page, file);
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
    await expectStage(page, 'history');
    const restored = await screen(page);
    expect(restored.tried).toEqual(['wien']);
    expect(restored.hypothesis).toBe('planck');
    expectNoConsoleErrors(errors);
  });
}
