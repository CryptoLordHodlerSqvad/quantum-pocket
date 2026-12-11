import { test, expect } from '@playwright/test';
import { DEPTHS } from '../../src/i18n/t.js';
import { assembleBench } from './helpers/bench.js';
import { expectedGap } from './helpers/gap.js';
import { advance, expectStage } from './helpers/explore.js';
import {
  chapterTexts,
  exportProgress,
  importProgress,
  playHypothesis,
  uiTexts,
  waitForGame,
} from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const TEST_FILE = 'progress.json';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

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
    await expect(page.locator('#chapter-intro')).toHaveText(texts['ch01.intro'][depth]);

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wien"] p').first()).toHaveText(
      texts['ch01.hypothesis.wien'][depth],
    );

    expect((await screen(page)).bench.ready).toBe(false);
    await playHypothesis(page, 'wien', 'flat');
    expect((await screen(page)).verdict.holds).toBe(false);
    await expect(page.locator('.chapter-stamp').first()).toBeVisible();
    await expect(page.locator('#chapter-gap')).toHaveText(expectedGap(lang, 'wien', 7));

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);

    await page.reload();
    await waitForGame(page);
    await expect(page.locator('#main-action')).toHaveText(ui['action.resume']);
    await page.tap('#main-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);
    const resumed = await screen(page);
    expect(resumed.tried).toContain('wien');
    await expect(page.locator('.depth-card')).toHaveCount(0);
    await expect(page.locator('.chapter-card[data-hypothesis="planck"] p').first()).toHaveText(
      texts['ch01.hypothesis.planck'][depth],
    );

    await page.tap('.chapter-card[data-hypothesis="planck"] button');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(true);
    await assembleBench(page);
    await page.tap('[data-choice="line"]');
    await expectStage(page, 'nature');
    await advance(page, 20000);
    await expectStage(page, 'verdict');
    expect((await screen(page)).verdict.holds).toBe(true);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expect(page.locator('#chapter-action')).toHaveText(ui['action.replay']);

    const file = test.info().outputPath(TEST_FILE);
    await exportProgress(page, file);

    await page.tap('#chapter-action');
    await expectStage(page, 'read');
    expect((await screen(page)).tried).toEqual([]);

    await importProgress(page, file);
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
    await expectStage(page, 'history');
    const restored = await screen(page);
    expect(restored.tried).toContain('wien');
    expect(restored.tried).toContain('planck');
    expectNoConsoleErrors(errors);
  });
}
