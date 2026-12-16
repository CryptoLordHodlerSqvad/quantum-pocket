import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';
import { shown } from './terms.js';

export { settleStamp } from './ch04.js';

export async function openChapter5(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch05')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch05');
}

export async function assembleSilverBench(page) {
  await page.tap('[data-instrument="silver-oven"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="knife-edge-magnet"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="glass-plate"]');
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
  if (!(await screen(page)).bench.ready) await assembleSilverBench(page);
  await page.tap('#chapter-action');
  await expectAsked(page);
}

export async function playFromPrediction(page, depth, choice) {
  await predictWith(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 3010);
  expect((await screen(page)).atoms).toBe(10);
  await advance(page, 5740);
  expect(await screen(page)).toMatchObject({ atoms: 240, developed: true, stage: 'nature' });
  await advance(page, 1200);
  await expectStage(page, 'verdict');
}

export async function playToVerdict(page, depth, hypothesis, choice) {
  await reachPrediction(page, hypothesis);
  await playFromPrediction(page, depth, choice);
}

export async function expectedTextInPage(page, key, depth, params) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = JSON.parse(
    readFileSync(new URL(`../../../i18n/ch05.${lang}.json`, import.meta.url), 'utf8'),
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

export async function engineInPage(page) {
  return page.evaluate(async () => {
    const { kind, separationMm } = await import(new URL('src/chapters/ch05.js', document.baseURI).href);
    const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
    const { formatNumber } = await import(new URL('src/i18n/format.js', document.baseURI).href);
    const chapter = await (await fetch(new URL('data/chapters/ch05.json', document.baseURI))).json();
    const lang = document.documentElement.lang;
    return {
      upper: kind.points(chapter, 7).filter((atom) => atom.up).length,
      separation: formatTimes(lang, separationMm(chapter), 2),
      half: formatNumber(lang, 0.5, { style: 'percent', maximumFractionDigits: 0 }),
    };
  });
}
