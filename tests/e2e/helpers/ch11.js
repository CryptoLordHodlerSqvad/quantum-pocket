import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export { settleStamp } from './ch04.js';

function readDictionary(lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/ch11.${lang}.json`, import.meta.url), 'utf8'));
}

async function dictionaryInPage(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return { lang, dictionary: readDictionary(lang) };
}

export async function openChapter11(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch11')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch11');
}

export async function assembleInterferometerBench(page) {
  await page.tap('[data-instrument="cascade"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="mach-zehnder"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="two-counters"]');
  await page.tap('[data-slot="detector"]');
  expect((await screen(page)).bench.ready).toBe(true);
}

export async function predictWith(page, depth, choice) {
  if ((await screen(page)).stage === 'nature') return;
  if (depth === 'explorer') {
    await page.tap(`[data-choice="${choice}"]`);
    return;
  }
  await page.tap('#predict-lock');
}

export async function reachPrediction(page, hypothesis) {
  await page.tap(`.chapter-card[data-hypothesis="${hypothesis}"] button:not(.term)`);
  await expectStage(page, 'bench');
  if (!(await screen(page)).bench.ready) await assembleInterferometerBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 4510);
  expect(await screen(page)).toMatchObject({ photons: 10 });
  await advance(page, 6530);
  expect(await screen(page)).toMatchObject({ photons: 1920, stage: 'nature' });
  await advance(page, 700);
  await expectStage(page, 'verdict');
}

export async function playToVerdict(page, depth, hypothesis, choice) {
  await reachPrediction(page, hypothesis);
  await playFromPrediction(page, depth, choice);
}

export async function expectedTextInPage(page, key, depth, params) {
  const { lang, dictionary } = await dictionaryInPage(page);
  return shown(
    await page.evaluate(
      async ({ lang, dictionary, key, depth, params }) => {
        const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
        const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
        return t(key, { depth, params });
      },
      { lang, dictionary, key, depth, params },
    ),
  );
}

export async function engineInPage(page) {
  return page.evaluate(async () => {
    const { runPhotons, stepCounts, totals, estimateAt } = await import(
      new URL('src/chapters/ch11-photons.js', document.baseURI).href
    );
    const chapter = await (await fetch(new URL('data/chapters/ch11.json', document.baseURI))).json();
    const photons = runPhotons(chapter, 7);
    const final = estimateAt(chapter, photons);
    return {
      V: final.V,
      error: final.error,
      totals: { ...totals(photons) },
      measured: stepCounts(chapter, photons).map((s) => s.d1),
    };
  });
}

export async function gapTextInPage(page, depth, verdict) {
  const { lang, dictionary } = await dictionaryInPage(page);
  return page.evaluate(
    async ({ lang, dictionary, depth, verdict }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      const { idealVisibility } = await import(new URL('src/chapters/ch11-photons.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch11.json', document.baseURI))).json();
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      return t('ch11.gap.einstein', {
        depth,
        params: {
          v: formatTimes(lang, verdict.V, 2),
          error: formatTimes(lang, verdict.error, 2),
          sigmas: formatTimes(lang, verdict.sigmas, 1),
          ideal: formatTimes(lang, idealVisibility(chapter), 2),
        },
      });
    },
    { lang, dictionary, depth, verdict },
  );
}

export async function estimateTextInPage(page, depth) {
  const { lang, dictionary } = await dictionaryInPage(page);
  return page.evaluate(
    async ({ lang, dictionary, depth }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { estimateText } = await import(new URL('src/ui/ch11-rows.js', document.baseURI).href);
      const { estimateAt, runPhotons } = await import(
        new URL('src/chapters/ch11-photons.js', document.baseURI).href
      );
      const chapter = await (await fetch(new URL('data/chapters/ch11.json', document.baseURI))).json();
      const base = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      const t = (key, options) => base(key, { ...options, depth });
      return estimateText(t, lang, estimateAt(chapter, runPhotons(chapter, 7)));
    },
    { lang, dictionary, depth },
  );
}
