import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export async function openChapter6(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch06')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch06');
}

export async function assembleComptonBench(page) {
  await page.tap('[data-instrument="molybdenum-tube"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="graphite-block"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="calcite-spectrometer"]');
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
  if (!(await screen(page)).bench.ready) await assembleComptonBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 3050);
  expect((await screen(page)).readings).toBe(10);
  await advance(page, 3800);
  await expectStage(page, 'verdict');
}

export async function playToVerdict(page, depth, hypothesis, choice) {
  await reachPrediction(page, hypothesis);
  await playFromPrediction(page, depth, choice);
}

export async function expectedTextInPage(page, key, depth, params) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = JSON.parse(
    readFileSync(new URL(`../../../i18n/ch06.${lang}.json`, import.meta.url), 'utf8'),
  );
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

export async function enginePeak(page, angle) {
  return page.evaluate(async (angle) => {
    const { points, peakOf } = await import(new URL('src/chapters/ch06.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch06.json', document.baseURI))).json();
    return peakOf(points(chapter, 7, angle)).x;
  }, angle);
}

export async function gapParams(page, verdict) {
  return page.evaluate(async ({ peak, shift, lambda0 }) => {
    const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
    const lang = document.documentElement.lang;
    return {
      peak: formatTimes(lang, peak, 1),
      shift: formatTimes(lang, shift, 1),
      lambda0: formatTimes(lang, lambda0, 1),
    };
  }, verdict);
}
