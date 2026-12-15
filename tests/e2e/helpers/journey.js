import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { assembleBench } from './bench.js';
import { advance } from './explore.js';
import { expectStage, screen } from './game.js';
import { gapParams } from './gap.js';

function readJson(name, lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/${name}.${lang}.json`, import.meta.url), 'utf8'));
}

export function chapterTexts(lang) {
  return readJson('ch01', lang);
}

export function uiTexts(lang) {
  return readJson('ui', lang);
}

export function chapterAction(dictionary, key, year) {
  return dictionary['action.chapter'].replace('{action}', dictionary[key]).replace('{year}', String(year));
}

export async function waitForGame(page) {
  await page.waitForFunction(() => Boolean(window.__game));
}

export async function expectedGapInPage(page, lang, hypothesisId, seed) {
  const params = gapParams(hypothesisId, seed);
  const ui = uiTexts(lang);
  return page.evaluate(
    async ({ lang, ui, params }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      return createTranslator({ dictionaries: { [lang]: ui }, lang, fallback: lang })('chapter.gap', {
        params,
      });
    },
    { lang, ui, params },
  );
}

export async function predict(page, depth, choice) {
  if ((await screen(page)).stage === 'nature') return;
  if (depth === 'explorer') {
    await page.tap(`[data-choice="${choice}"]`);
    return;
  }
  await page.tap(choice === 'line' ? '#predict-more' : '#predict-less');
  await page.tap('#predict-lock');
}

export async function playHypothesis(page, depth, id, choice) {
  await page.tap(`.chapter-card[data-hypothesis="${id}"] button`);
  await expectStage(page, 'bench');
  await assembleBench(page);
  await predict(page, depth, choice);
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
}

async function openSheet(page) {
  await page.tap('#depth-label');
  await expect(page.locator('#progress-actions')).toBeVisible();
}

export async function exportProgress(page, path) {
  await openSheet(page);
  const save = page.locator('#progress-save');
  await save.scrollIntoViewIfNeeded();
  const [download] = await Promise.all([page.waitForEvent('download'), save.tap()]);
  await download.saveAs(path);
  await page.goBack();
  await expect(page.locator('#depth-panel')).toBeHidden();
}

export async function importProgress(page, path) {
  await openSheet(page);
  const load = page.locator('#progress-load');
  await load.scrollIntoViewIfNeeded();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), load.tap()]);
  await chooser.setFiles(path);
  await expect(page.locator('#progress-confirm')).toBeVisible();
  const replace = page.locator('#progress-replace');
  await replace.scrollIntoViewIfNeeded();
  await Promise.all([page.waitForEvent('load'), replace.tap()]);
  await waitForGame(page);
}
