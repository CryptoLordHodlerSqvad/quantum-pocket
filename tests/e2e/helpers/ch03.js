import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';

export function readChapterTexts(lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/ch03.${lang}.json`, import.meta.url), 'utf8'));
}

export async function gapInPage(page, verdict, depth) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readChapterTexts(lang);
  const params = {
    count: verdict.count,
    total: verdict.total,
    zeros: verdict.zeros,
    thomson: verdict.thomson,
    expected: Math.round(verdict.expected * 10) / 10,
  };
  return page.evaluate(
    async ({ lang, dictionary, depth, params }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      return t('ch03.gap.thomson', { depth, params });
    },
    { lang, dictionary, depth, params },
  );
}

export async function engineInPage(page, formula) {
  return page.evaluate(
    async ({ formula }) => {
      const { judge, measuredPoints, scatterings } = await import(
        new URL('src/chapters/ch03.js', document.baseURI).href
      );
      const chapter = await (await fetch(new URL('data/chapters/ch03.json', document.baseURI))).json();
      const hits = scatterings(chapter, 7);
      return {
        verdict: judge(chapter, hits, formula),
        measured: measuredPoints(chapter, hits).map((p) => p.count),
      };
    },
    { formula },
  );
}

export async function predictWith(page, depth, choice) {
  if ((await screen(page)).stage === 'nature') return;
  if (depth === 'explorer') {
    await page.tap(`[data-choice="${choice}"]`);
    return;
  }
  await page.tap('#predict-lock');
}

export async function assembleBench(page) {
  await page.tap('[data-instrument="radium-c"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="gold-foil"]');
  await page.tap('[data-slot="sample"]');
  await page.tap('[data-instrument="zinc-sulphide-screen"]');
  await page.tap('[data-slot="detector"]');
  await page.tap('[data-instrument="vacuum-box"]');
  await page.tap('[data-slot="accessory"]');
  expect((await screen(page)).bench.ready).toBe(true);
}

export async function openChapterFromHome(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch03')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch03');
}

export async function setRange(page, selector, value) {
  await page.evaluate(
    ({ selector, value }) => {
      const range = document.querySelector(selector);
      range.value = String(value);
      range.dispatchEvent(new Event('input', { bubbles: true }));
    },
    { selector, value },
  );
}
