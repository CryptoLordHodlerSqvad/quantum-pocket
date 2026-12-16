import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { screen, expectStage, waitForGame } from './helpers/game.js';

function readJson(name) {
  return JSON.parse(readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8'));
}

function readTexts(lang) {
  const read = (name) => readJson(`i18n/${name}.json`);
  return { ...read(`ui.${lang}`), ...read(`ch01.${lang}`) };
}

function personOf(chapter, id) {
  return chapter.steps.find((step) => step.id === id).person;
}

async function startSteps(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function stepId(page) {
  return (await screen(page)).steps.id;
}

async function playPaschen(page) {
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
}

async function playLummerPringsheim(page) {
  await page.tap('[data-value="0.0000012"]');
  await page.tap('[data-value="0.0000123"]');
  await page.tap('#step-next');
}

async function playRubensKurlbaum(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  if (!(await screen(page)).bench.ready) {
    await page.tap('[data-instrument="cavity"]');
    await page.tap('[data-slot="source"]');
    await page.tap('[data-instrument="thermopile"]');
    await page.tap('[data-slot="detector"]');
  }
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('[data-bet="no"]');
  await page.tap('#step-next');
}

test.setTimeout(120000);

test('each overlay stamp gets a verdict sentence naming its series', async ({ page }) => {
  const chapter = readJson('data/chapters/ch01.json');
  await startSteps(page);
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  const texts = readTexts(lang);
  const verdict = (key, id) => texts[`ch01.step.${key}`].replace('{person}', personOf(chapter, id));

  await expect.poll(() => stepId(page)).toBe('paschen');
  await playPaschen(page);
  await expect.poll(() => stepId(page)).toBe('lummerPringsheim');
  await playLummerPringsheim(page);
  await expect.poll(() => stepId(page)).toBe('rubensKurlbaum');
  await playRubensKurlbaum(page);

  await expect.poll(() => stepId(page)).toBe('rayleigh');
  await expect(page.locator('.step-series-verdict')).toHaveCount(0);
  await page.tap('[data-bet="no"]');
  await expect(page.locator('.step-series-verdict')).toHaveCount(2);
  await expect(page.locator('.step-series-verdict').nth(0)).toHaveText(verdict('seriesHolds', 'rubensKurlbaum'));
  await expect(page.locator('.step-series-verdict').nth(1)).toHaveText(verdict('seriesFails', 'paschen'));
  await page.tap('#step-next');

  await expect.poll(() => stepId(page)).toBe('planck');
  await page.tap('[data-bet="yes"]');
  await expect(page.locator('.step-series-verdict')).toHaveCount(3);
  const planck = chapter.steps.find((step) => step.id === 'planck');
  const expected = planck.on.map((id) => verdict('seriesHolds', id));
  await expect(page.locator('.step-series-verdict')).toHaveText(expected);
});
