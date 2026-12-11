import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, expectTargetsAtLeast, trackConsoleErrors } from './helpers/page-checks.js';

const PROGRESS_KEY = 'quantum-pocket.progress';

function chapterTexts(lang) {
  const url = new URL(`../../i18n/ch01.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

test('the first page is found on entering', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);
  const lang = await page.evaluate(() => document.documentElement.lang);
  const texts = chapterTexts(lang);

  const entered = await screen(page);
  expect(entered.notebook.found).toEqual(['ch01/beckmann']);
  expect(entered.notebook.hasNew).toBe(true);
  await expect(page.locator('#notebook-open')).toBeVisible();

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  const found = page.locator('.notebook-page:not(.notebook-silhouette)');
  await expect(found).toHaveCount(1);
  const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
  const { params } = chapter.anecdotes.find((item) => item.id === 'beckmann');
  const expected = texts['ch01.anecdote.beckmann'].explorer.replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
  await expect(found).toContainText(expected);
  await expect(page.locator('.notebook-silhouette')).toHaveCount(7);
  const opened = (await screen(page)).notebook;
  expect(opened.open).toBe(true);
  expect(opened.hasNew).toBe(false);
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await page.goBack();
  await expect(page.locator('#notebook-panel')).toBeHidden();
  const closed = await screen(page);
  expect(closed.notebook.open).toBe(false);
  expect(closed.stage).toBe('read');
  expectNoConsoleErrors(errors);
});

test('hidden while the player reasons', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expect(page.locator('#notebook-open')).toBeHidden();

  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await expect(page.locator('#notebook-open')).toBeVisible();
  expect((await screen(page)).notebook.found).toContain('ch01/rock-salt-plate');

  await assembleBench(page);
  await expectStage(page, 'predict');
  await expect(page.locator('#notebook-open')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('a verdict unlocks its page and it survives a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapter(page);

  await page.tap('#chapter-action');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  const verdict = (await screen(page)).notebook.found;
  expect(verdict).toContain('ch01/infinity');
  expect(verdict).not.toContain('ch01/same-session');

  await page.reload();
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  expect((await screen(page)).notebook.found).toEqual(['ch01/beckmann', 'ch01/rock-salt-plate', 'ch01/infinity', 'ch01/wien-necessary']);
  await expect(page.locator('#notebook-open')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('an old save without notebook still resumes', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const save = {
    version: 1,
    chapter: 'ch01',
    snapshot: { stage: 'bench', hypothesis: 'wien', tried: [], temperature: null, challenges: [] },
  };
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    { key: PROGRESS_KEY, value: JSON.stringify(save) },
  );
  await openChapter(page);

  const resumed = await screen(page);
  expect(resumed.stage).toBe('bench');
  expect(resumed.notebook.found).toEqual(['ch01/beckmann', 'ch01/rock-salt-plate']);
  expectNoConsoleErrors(errors);
});
