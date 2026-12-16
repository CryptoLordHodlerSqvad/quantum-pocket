import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export { settleStamp } from './ch04.js';

function readDictionary(lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/ch10.${lang}.json`, import.meta.url), 'utf8'));
}

export async function openChapter10(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch10')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch10');
}

export async function assembleBellBench(page) {
  await page.tap('[data-instrument="calcium-cascade"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="two-channel-polarizers"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="photomultipliers"]');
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
  if (!(await screen(page)).bench.ready) await assembleBellBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 4510);
  expect((await screen(page)).pairs).toBe(10);
  await advance(page, 6560);
  expect(await screen(page)).toMatchObject({ pairs: 2048, stage: 'nature' });
  await advance(page, 700);
  await expectStage(page, 'verdict');
}

export async function playToVerdict(page, depth, hypothesis, choice) {
  await reachPrediction(page, hypothesis);
  await playFromPrediction(page, depth, choice);
}

export async function expectedTextInPage(page, key, depth, params) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readDictionary(lang);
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
    const { runPairs, estimateAt, crackAt, checkpointsOf } = await import(
      new URL('src/chapters/ch10-pairs.js', document.baseURI).href
    );
    const chapter = await (await fetch(new URL('data/chapters/ch10.json', document.baseURI))).json();
    const pairs = runPairs(chapter, 7);
    const final = estimateAt(pairs, pairs.length);
    return {
      S: final.S,
      error: final.error,
      cracked: crackAt(chapter, pairs),
      measured: checkpointsOf(chapter, pairs).map((c) => Number(c.S.toFixed(4))),
    };
  });
}

export async function gapTextInPage(page, depth, verdict) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readDictionary(lang);
  return page.evaluate(
    async ({ lang, dictionary, depth, verdict }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      const { idealS } = await import(new URL('src/chapters/ch10-pairs.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch10.json', document.baseURI))).json();
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      return t('ch10.gap.local', {
        depth,
        params: {
          s: formatTimes(lang, verdict.S, 2),
          error: formatTimes(lang, verdict.error, 2),
          sigmas: formatTimes(lang, verdict.sigmas, 1),
          wall: chapter.experiment.wallS,
          ideal: formatTimes(lang, idealS(chapter), 2),
        },
      });
    },
    { lang, dictionary, depth, verdict },
  );
}

export async function estimateTextInPage(page, depth, count) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readDictionary(lang);
  return page.evaluate(
    async ({ lang, dictionary, depth, count }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { estimateText } = await import(new URL('src/ui/ch10-rows.js', document.baseURI).href);
      const { estimateAt, runPairs } = await import(new URL('src/chapters/ch10-pairs.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch10.json', document.baseURI))).json();
      const translator = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      const t = (key, options) => translator(key, { depth, ...options });
      return estimateText(t, lang, estimateAt(runPairs(chapter, 7), count));
    },
    { lang, dictionary, depth, count },
  );
}
