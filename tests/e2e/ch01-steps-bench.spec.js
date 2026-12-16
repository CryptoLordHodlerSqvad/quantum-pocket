import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { screen, expectStage, waitForGame } from './helpers/game.js';

function readTexts(lang) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));
  return { ...read(`ui.${lang}`), ...read(`ch01.${lang}`) };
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

async function playTo(page, id) {
  await expect.poll(async () => (await screen(page)).steps.id).toBe('paschen');
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
  await expect.poll(async () => (await screen(page)).steps.id).toBe('lummerPringsheim');
  await page.tap('[data-value="0.0000012"]');
  await page.tap('[data-value="0.0000123"]');
  await page.tap('#step-next');
  await expect.poll(async () => (await screen(page)).steps.id).toBe(id);
}

async function openBench(page) {
  await page.tap('#step-go');
  await expectStage(page, 'bench');
  if (!(await screen(page)).bench.ready) {
    await page.tap('[data-instrument="cavity"]');
    await page.tap('[data-slot="source"]');
    await page.tap('[data-instrument="thermopile"]');
    await page.tap('[data-slot="detector"]');
  }
}

test.setTimeout(120000);

test('the assembled bench returns to the step bet screen, not the prediction', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'rubensKurlbaum');
  const texts = readTexts((await page.evaluate(() => document.documentElement.lang)).slice(0, 2));
  await openBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  const state = await screen(page);
  expect(state.steps.id).toBe('rubensKurlbaum');
  expect(state.steps.assembled).toBe(true);
  await expect(page.locator('[data-choice]')).toHaveCount(0);
  await expect(page.locator('#steps .curve-hypothesis')).toBeAttached();
  await expect(page.locator('#steps .chart-point')).toHaveCount(0);
  await expect(page.locator('[data-bet]')).toHaveCount(3);
  await expect(page.locator('#step-ask')).toHaveText(texts['ch01.step.rubensKurlbaum.ask']);

  const stages = [];
  await page.tap('[data-bet="yes"]');
  stages.push((await screen(page)).stage);
  await expect(page.locator('#steps .chart-point').first()).toBeAttached();
  await expect(page.locator('.chapter-stamp')).toHaveCount(1);
  await expect(page.locator('#step-bet-line')).toHaveText(texts['ch01.step.bet.wrong']);
  expect(stages.every((stage) => !['predict', 'nature', 'verdict'].includes(stage))).toBe(true);

  await page.tap('#step-next');
  await expect.poll(async () => (await screen(page)).steps.id).toBe('rayleigh');
  const after = await screen(page);
  expect(after.steps.assembled).toBe(false);
  expect(after.notebook.found).toContain('ch01/beckmann');
});

test('browser back from the bench returns to the step screen unassembled', async ({ page }) => {
  await startSteps(page);
  await playTo(page, 'rubensKurlbaum');
  await openBench(page);
  await expectStage(page, 'bench');
  await page.goBack();
  await expect(page.locator('#step-go')).toBeVisible();
  expect((await screen(page)).steps.assembled).toBe(false);
});
