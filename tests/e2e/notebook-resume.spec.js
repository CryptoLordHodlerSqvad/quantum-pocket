import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const PROGRESS_KEY = 'quantum-pocket.progress';

function chapterTexts(lang) {
  const url = new URL(`../../i18n/ch01.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

async function seedSave(page, save) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    { key: PROGRESS_KEY, value: JSON.stringify(save) },
  );
}

function oldSave(snapshot) {
  return { version: 1, chapter: 'ch01', snapshot: { temperature: null, challenges: [], ...snapshot } };
}

test('an old save at predict gets the pages of the moments passed', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedSave(page, oldSave({ stage: 'predict', hypothesis: 'wien', tried: [] }));
  await openChapter(page);

  const resumed = await screen(page);
  expect(resumed.notebook.found).toEqual(['ch01/beckmann', 'ch01/rock-salt-plate']);
  expect(resumed.notebook.hasNew).toBe(true);
  expectNoConsoleErrors(errors);
});

test('an old save at explore gets the pages of the verdicts passed', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedSave(page, oldSave({ stage: 'explore', hypothesis: 'planck', tried: ['wien'] }));
  await openChapter(page);

  const resumed = await screen(page);
  expect(resumed.stage).toBe('explore');
  expect(resumed.notebook.found).toEqual([
    'ch01/beckmann',
    'ch01/rock-salt-plate',
    'ch01/infinity',
    'ch01/wien-necessary',
    'ch01/same-session',
    'ch01/rubens-visit',
  ]);
  expect(resumed.notebook.hasNew).toBe(true);

  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  const found = page.locator('.notebook-page:not(.notebook-silhouette)');
  await expect(found).toHaveCount(6);
  await expect(page.locator('.notebook-silhouette')).toHaveCount(2);
  await expect(page.locator('#notebook-count')).toContainText('6');
  await expect(page.locator('#notebook-count')).toContainText('8');

  const lang = await page.evaluate(() => document.documentElement.lang);
  const texts = chapterTexts(lang);
  const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
  const { params } = chapter.anecdotes.find((item) => item.id === 'wien-necessary');
  const expected = texts['ch01.anecdote.wienNecessary'].explorer.replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
  await expect(found.filter({ hasText: expected })).toHaveCount(1);
  await expectNoAxeViolations(page);

  await expect
    .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).notebook.found, PROGRESS_KEY))
    .toContain('ch01/wien-necessary');
  expectNoConsoleErrors(errors);
});

test('a save with a notebook gets the pages passed since', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedSave(page, {
    version: 1,
    chapter: 'ch01',
    notebook: { found: ['ch01/beckmann'], seen: ['ch01/beckmann'] },
    snapshot: { stage: 'bench', hypothesis: 'wien', tried: [], temperature: null, challenges: [] },
  });
  await openChapter(page);

  const resumed = await screen(page);
  expect(resumed.notebook.found).toEqual(['ch01/beckmann', 'ch01/rock-salt-plate']);
  expect(resumed.notebook.hasNew).toBe(true);
  expectNoConsoleErrors(errors);
});

test('a save with unknown or repeated notebook ids keeps only the known pages', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const crafted = Array.from({ length: 2000 }, (_, i) => `ch01/fake-${i}`);
  await seedSave(page, {
    version: 1,
    chapter: 'ch01',
    notebook: { found: ['ch01/beckmann', 'ch01/beckmann', ...crafted], seen: [...crafted, 'ch01/beckmann'] },
    snapshot: { stage: 'read', hypothesis: null, tried: [], temperature: null, challenges: [] },
  });
  await openChapter(page);

  const resumed = await screen(page);
  expect(resumed.notebook.found).toEqual(['ch01/beckmann']);
  expect(resumed.notebook.seen).toEqual(['ch01/beckmann']);
  await page.tap('#notebook-open');
  await expect(page.locator('.notebook-page:not(.notebook-silhouette)')).toHaveCount(1);
  expectNoConsoleErrors(errors);
});
