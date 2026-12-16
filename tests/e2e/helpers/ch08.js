import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export const SAMPLE_TIMEOUT = 60000;

export async function openChapter8(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch08')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch08');
}

export async function assembleOrbitalBench(page) {
  await page.tap('[data-instrument="many-atoms"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="position-detector"]');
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
  if (!(await screen(page)).bench.ready) await assembleOrbitalBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 3050);
  expect((await screen(page)).points).toBe(10);
  await advance(page, 9700);
  await expectStage(page, 'verdict');
}

export async function playToVerdict(page, depth, hypothesis, choice) {
  await reachPrediction(page, hypothesis);
  await playFromPrediction(page, depth, choice);
}

export async function expectedTextInPage(page, key, depth, params) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = JSON.parse(
    readFileSync(new URL(`../../../i18n/ch08.${lang}.json`, import.meta.url), 'utf8'),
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

export async function reachVerdict(page) {
  await openChapter8(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'dots', 'dots');
}

export async function reachExplore(page) {
  await reachVerdict(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

export async function waitForSampled(page, timeout = SAMPLE_TIMEOUT) {
  await expect
    .poll(async () => {
      const { points, total } = (await screen(page)).explore;
      return points === total;
    }, { timeout })
    .toBe(true);
  return (await screen(page)).explore;
}

export async function engineBeyond(page) {
  return page.evaluate(async () => {
    const { countBeyond, measure } = await import(new URL('src/chapters/ch08.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch08.json', document.baseURI))).json();
    return countBeyond(chapter, measure(chapter, 7));
  });
}

export async function gapParams(page, verdict) {
  return page.evaluate(
    async ({ beyond, count, radius, within, orbit, fraction }) => {
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      const { formatNumber } = await import(new URL('src/i18n/format.js', document.baseURI).href);
      const lang = document.documentElement.lang;
      return {
        beyond,
        count,
        radius,
        within,
        orbit: formatTimes(lang, orbit, 1),
        percent: formatNumber(lang, fraction, { style: 'percent', maximumFractionDigits: 0 }),
      };
    },
    verdict,
  );
}
