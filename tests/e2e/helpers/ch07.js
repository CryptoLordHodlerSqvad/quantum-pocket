import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export { settleStamp } from './ch04.js';

function readDictionary(lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/ch07.${lang}.json`, import.meta.url), 'utf8'));
}

export async function openChapter7(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch07')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch07');
}

export async function assembleDiffractionBench(page) {
  await page.tap('[data-instrument="electron-gun"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="nickel-crystal"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="faraday-collector"]');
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
  if (!(await screen(page)).bench.ready) await assembleDiffractionBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 3010);
  expect((await screen(page)).readings).toBe(10);
  await advance(page, 7700);
  expect(await screen(page)).toMatchObject({ readings: 87, stage: 'nature' });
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
    const { judge } = await import(new URL('src/chapters/ch07.js', document.baseURI).href);
    const { runReadings, scanPeaks } = await import(new URL('src/chapters/ch07-scan.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch07.json', document.baseURI))).json();
    const measured = runReadings(chapter, 7);
    return {
      peaks: scanPeaks(chapter, measured),
      moved: judge(chapter, measured, 'transparent').worst.moved,
    };
  });
}

export async function peaksTextInPage(page, depth) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readDictionary(lang);
  return page.evaluate(
    async ({ lang, dictionary, depth }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { formatList } = await import(new URL('src/i18n/format.js', document.baseURI).href);
      const { runReadings, scanPeaks } = await import(new URL('src/chapters/ch07-scan.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch07.json', document.baseURI))).json();
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      const items = scanPeaks(chapter, runReadings(chapter, 7)).map((p) =>
        t('ch07.peakAt', { depth, params: { angle: p.x, voltage: p.voltage } }),
      );
      return t('ch07.peaks', { depth, params: { peaks: formatList(lang, items) } });
    },
    { lang, dictionary, depth },
  );
}
