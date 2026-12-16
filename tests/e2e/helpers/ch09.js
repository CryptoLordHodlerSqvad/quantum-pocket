import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export { settleStamp } from './ch04.js';

function readDictionary(lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/ch09.${lang}.json`, import.meta.url), 'utf8'));
}

export async function openChapter9(page) {
  await page.goto('./?seed=9');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch09')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch09');
}

export async function assembleChamberBench(page) {
  await page.tap('[data-instrument="cosmic-rays"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="lead-plate"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="cloud-chamber"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('[data-instrument="electromagnet"]');
  await page.tap('[data-slot="accessory"]');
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
  if (!(await screen(page)).bench.ready) await assembleChamberBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 10);
  expect(await screen(page)).toMatchObject({ photo: true, drops: 78, points: 0 });
  await expect(page.locator('#ch09-chamber .ch09-drop')).toHaveCount(78);
  await advance(page, 1800);
  expect((await screen(page)).readings).toEqual(['below', 'above']);
  await advance(page, 900);
  expect(await screen(page)).toMatchObject({ readings: ['below', 'above', 'length'], stage: 'nature' });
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

export async function verdictTextsInPage(page, depth, hypothesis) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readDictionary(lang);
  return page.evaluate(
    async ({ lang, dictionary, depth, hypothesis }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      const { judge, measurements } = await import(new URL('src/chapters/ch09.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch09.json', document.baseURI))).json();
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      const w = judge(chapter, measurements(chapter), hypothesis).worst;
      const f = (value, d) => formatTimes(lang, value, d);
      const momenta = t('ch09.momenta', { depth, params: { below: f(w.below, 1), above: f(w.above, 1) } });
      if (hypothesis === 'electron') {
        const params = { above: f(w.above, 1), below: f(w.below, 1), gain: f(w.gain, 1) };
        return { momenta, gap: t('ch09.gap.electron', { depth, params }) };
      }
      if (hypothesis === 'proton') {
        const params = {
          kinetic: f(w.kinetic, 2),
          range: f(w.range, 2),
          length: f(w.length, 1),
          times: f(w.times, 0),
        };
        return { momenta, gap: t('ch09.gap.proton', { depth, params }) };
      }
      return { momenta, gap: null };
    },
    { lang, dictionary, depth, hypothesis },
  );
}
