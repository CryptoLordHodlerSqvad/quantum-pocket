import { test, expect } from './helpers/cards-test.js';
import { DEPTHS } from '../../src/i18n/t.js';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import { screen, expectStage } from './helpers/game.js';
import { chapterTexts, uiTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const round2 = (value) => Number(value.toFixed(2));

async function langOf(page) {
  return page.evaluate(() => document.documentElement.lang);
}

async function predictNoteInPage(page, depth) {
  const lang = await langOf(page);
  const dictionary = uiTexts(lang);
  return page.evaluate(
    async ({ lang, dictionary, depth }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      return t('chapter.predictNote', { depth });
    },
    { lang, dictionary, depth },
  );
}

async function outcomeTextInPage(page, depth, outcome) {
  const lang = await langOf(page);
  const dictionary = { ...uiTexts(lang), ...chapterTexts(lang) };
  return page.evaluate(
    async ({ lang, dictionary, depth, outcome }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { outcomeText } = await import(new URL('src/ui/outcome-line.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch01.json', document.baseURI))).json();
      const translator = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      const t = (key, options) => translator(key, { depth, ...options });
      return outcomeText(t, chapter, outcome, lang);
    },
    { lang, dictionary, depth, outcome },
  );
}

async function pointAt1673(page) {
  return page.evaluate(async () => {
    const { answer, measurePoints } = await import(new URL('src/chapters/ch01.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch01.json', document.baseURI))).json();
    const found = answer(chapter, measurePoints(chapter.experiment, 7));
    return { value: found.value, sigma: found.error };
  });
}

async function expectStampBeforeOutcome(page) {
  const before = await page.evaluate(() => {
    const stamps = document.querySelectorAll('.chapter-stamp');
    const stamp = stamps[stamps.length - 1];
    const outcome = document.querySelector('#chapter-outcome');
    return Boolean(stamp && outcome && stamp.compareDocumentPosition(outcome) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(before).toBe(true);
}

async function expectOutcome(page, depth, prediction) {
  const { outcome } = (await screen(page)).verdict;
  if (depth === 'explorer') {
    expect(outcome).toEqual({ kind: 'choice', hypothesis: 'wien', agrees: false });
  } else {
    const point = await pointAt1673(page);
    const predicted = round2(prediction);
    const measured = round2(point.value);
    const error = round2(point.sigma);
    expect(outcome).toEqual({
      kind: 'number',
      predicted,
      measured,
      error,
      within: Math.abs(predicted - measured) <= error + 1e-9,
      params: { temperature: 1400 },
    });
  }
  await expect(page.locator('#chapter-outcome')).toBeVisible();
  await expect(page.locator('#chapter-outcome')).toHaveText(await outcomeTextInPage(page, depth, outcome));
  await expectStampBeforeOutcome(page);
}

async function predictAndRun(page, depth) {
  if (depth === 'explorer') {
    await page.tap('[data-choice="flat"]');
  } else {
    await page.tap('#predict-more');
    await page.tap('#predict-lock');
  }
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
}

for (const depth of DEPTHS) {
  test(`prediction outcome at the ${depth} depth`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);

    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.tap('#chapter-entry');
    await expectStage(page, 'read');
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
    await expectStage(page, 'bench');
    await assembleBench(page);
    await expect(page.locator('#chapter-predict-note')).toBeVisible();
    await expect(page.locator('#chapter-predict-note')).toHaveText(await predictNoteInPage(page, depth));

    await predictAndRun(page, depth);
    await expectOutcome(page, depth, (await screen(page)).prediction);

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
    await expectStage(page, 'bench');
    expect((await screen(page)).bench.ready).toBe(true);
    const { prediction } = await screen(page);
    await page.tap('#chapter-action');
    await expectStage(page, 'nature');
    expect((await screen(page)).prediction).toEqual(prediction);
    await advance(page, 20000);
    await expectStage(page, 'verdict');
    const planck = await screen(page);
    expect(planck.verdict.holds).toBe(true);
    expect(planck.verdict.outcome).toBeTruthy();
    if (depth === 'explorer') {
      expect(planck.verdict.outcome).toEqual({ kind: 'choice', hypothesis: 'wien', agrees: false, earlier: true });
    }

    await page.tap('#chapter-action');
    await expectStage(page, 'explore');
    await page.tap('#chapter-action');
    await expectStage(page, 'history');
    await expect(page.locator('#chapter-your-prediction')).toBeVisible();
    expectNoConsoleErrors(errors);
  });
}
