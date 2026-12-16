import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { advance } from './helpers/explore.js';
import { expectStage, screen } from './helpers/game.js';
import { chapterAction, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const DEPTHS = ['explorer', 'enthusiast'];

function readChapterTexts(lang) {
  return JSON.parse(readFileSync(new URL(`../../i18n/ch02.${lang}.json`, import.meta.url), 'utf8'));
}

async function expectedGapInPage(page, depth) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readChapterTexts(lang);
  return page.evaluate(
    async ({ lang, dictionary, depth }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      return t('ch02.gap', { depth, params: { count: 0, seconds: 3 } });
    },
    { lang, dictionary, depth },
  );
}

async function violetCount(page) {
  return page.evaluate(async () => {
    const { kind } = await import(new URL('src/chapters/ch02.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch02.json', document.baseURI))).json();
    return kind.points(chapter, 7)[2].times.length;
  });
}

async function predictWith(page, depth, choice) {
  if (depth === 'explorer') {
    await page.tap(`[data-choice="${choice}"]`);
    return;
  }
  await page.tap('#predict-lock');
}

async function assembleLithiumBench(page) {
  await page.tap('[data-instrument="mercury-lamp"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="lithium"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="collector"]');
  await page.tap('[data-slot="detector"]');
  expect((await screen(page)).bench.ready).toBe(true);
}

async function openChapterFromHome(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch02')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch02');
}

for (const depth of DEPTHS) {
  test(`chapter 2 journey at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapterFromHome(page);
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    await page.tap('.chapter-card[data-hypothesis="wave"] button:not(.term)');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(false);
    await assembleLithiumBench(page);
    await page.tap('#chapter-action');
    await expectStage(page, 'predict');
    await predictWith(page, depth, 'later');
    await expectStage(page, 'nature');

    await advance(page, 3100);
    expect(await screen(page)).toMatchObject({ points: 1, measured: [0], light: 'green', electrons: 0 });
    await advance(page, 6000);
    await expectStage(page, 'verdict');
    expect((await screen(page)).verdict).toMatchObject({ holds: false, light: 'red', count: 0 });
    await expect(page.locator('#chapter-gap')).toHaveText(await expectedGapInPage(page, depth));

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('.chapter-card[data-hypothesis="wave"]')).toHaveClass(/discarded/);

    await page.tap('.chapter-card[data-hypothesis="einstein"] button:not(.term)');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(true);
    await page.tap('#chapter-action');
    await expectStage(page, 'nature');
    expect((await screen(page)).prediction).not.toBeNull();

    await advance(page, 4600);
    expect(await screen(page)).toMatchObject({ light: 'violet' });
    await advance(page, 2900);
    const electrons = (await screen(page)).electrons;
    expect(electrons).toBe(await violetCount(page));
    expect(electrons).toBeGreaterThan(0);
    await advance(page, 1000);
    await expectStage(page, 'verdict');
    expect((await screen(page)).verdict.holds).toBe(true);
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    expect((await screen(page)).explore).toMatchObject({ metal: 'lithium', thz: 740 });
    await page.evaluate(() => {
      const range = document.querySelector('#explore-frequency');
      range.value = '600';
      range.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect.poll(async () => (await screen(page)).explore.challenges).toContain('threshold');
    await page.tap('[data-metal="sodium"]');
    await expect.poll(async () => (await screen(page)).explore.challenges).toContain('slope');
    await expect(page.locator('#chapter svg polyline[class*="curve-hypothesis"]')).toBeAttached();
    await expectNoAxeViolations(page);

    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    expectNoConsoleErrors(errors);
  });
}

test('chapter 2 at the researcher depth resumes halfway after a reload', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);

  await openChapterFromHome(page);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wave"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleLithiumBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectNoAxeViolations(page);
  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await advance(page, 3500);
  expect(await screen(page)).toMatchObject({ light: 'green', electrons: 0 });
  await expectNoAxeViolations(page);
  await advance(page, 5000);
  await expectStage(page, 'verdict');
  await expect(page.locator('#chapter-gap')).toHaveText(await expectedGapInPage(page, 'researcher'));
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await waitForGame(page);
  const ui = uiTexts(await page.evaluate(() => document.documentElement.lang));
  await expect(page.locator('#main-action')).toHaveText(chapterAction(ui, 'action.resume', 1916));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const resumed = await screen(page);
  expect(resumed.chapter).toBe('ch02');
  expect(resumed.tried).toContain('wave');
  await expect(page.locator('.chapter-card[data-hypothesis="wave"]')).toHaveClass(/discarded/);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
