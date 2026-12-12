import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const PROGRESS_KEY = 'quantum-pocket.progress';

function readI18n(file, lang) {
  const url = new URL(`../../i18n/${file}.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function expectScreen(page, name) {
  await expect.poll(async () => (await screen(page)).screen).toBe(name);
}

async function currentLang(page) {
  return page.evaluate(() => document.documentElement.lang);
}

async function waitForGame(page) {
  await page.waitForFunction(() => Boolean(window.__game));
}

async function storedProgress(page) {
  return page.evaluate((key) => localStorage.getItem(key), PROGRESS_KEY);
}

async function leaveGameWithEmptyStorage(page) {
  await page.goto('./package.json');
  await page.evaluate(() => localStorage.clear());
  await page.goto('./?seed=7');
  await waitForGame(page);
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expectScreen(page, 'chapter');
}

async function reachBench(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
}

async function openSheet(page) {
  await page.tap('#depth-label');
  await expect(page.locator('#progress-actions')).toBeVisible();
}

async function tapInSheet(page, selector) {
  const target = page.locator(selector);
  await target.scrollIntoViewIfNeeded();
  await target.tap();
}

async function chooseFile(page, file) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tapInSheet(page, '#progress-load')]);
  await chooser.setFiles(file);
}

test('a saved file brings the stage back after the storage is cleared', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachBench(page);
  await page.tap('#depth-label');
  await expectNoAxeViolations(page);

  const lang = await currentLang(page);
  const save = page.locator('#progress-save');
  await save.scrollIntoViewIfNeeded();
  const [download] = await Promise.all([page.waitForEvent('download'), save.tap()]);
  expect(download.suggestedFilename()).toMatch(/^quantum-pocket-\d{4}-\d{2}-\d{2}\.json$/);
  const file = test.info().outputPath('progress.json');
  await download.saveAs(file);
  await expect(page.locator('#progress-status')).toHaveText(readI18n('ui', lang)['progress.saved']);
  const saved = await storedProgress(page);

  await leaveGameWithEmptyStorage(page);
  await openChapter(page);
  await expectStage(page, 'read');

  await openSheet(page);
  await chooseFile(page, file);
  await expect(page.locator('#progress-confirm')).toBeVisible();
  await expect(page.locator('#progress-actions')).toBeHidden();
  await expect(page.locator('#progress-question')).toBeFocused();
  await expectNoAxeViolations(page);

  await tapInSheet(page, '#progress-cancel');
  await expect(page.locator('#progress-confirm')).toBeHidden();
  await expectStage(page, 'read');

  await chooseFile(page, file);
  await expect(page.locator('#progress-confirm')).toBeVisible();
  await Promise.all([page.waitForEvent('load'), tapInSheet(page, '#progress-replace')]);
  await waitForGame(page);
  await expectScreen(page, 'chapter');
  await expectStage(page, 'bench');
  expect(await storedProgress(page)).toBe(saved);
  expectNoConsoleErrors(errors);
});

test('a broken file is refused and nothing changes', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachBench(page);
  await openSheet(page);
  const before = await storedProgress(page);

  await page.setInputFiles('#progress-file', {
    name: 'progress.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"game":"quantum-pocket", oops'),
  });
  const lang = await currentLang(page);
  await expect(page.locator('#progress-alert')).toHaveText(readI18n('ui', lang)['progress.invalid']);
  await expect(page.locator('#progress-confirm')).toBeHidden();
  expect(await storedProgress(page)).toBe(before);
  await expectStage(page, 'bench');
  expectNoConsoleErrors(errors);
});

test('a file from a newer version is refused with its own message', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachBench(page);
  await openSheet(page);
  const before = await storedProgress(page);

  const newer = JSON.stringify({
    game: 'quantum-pocket',
    version: 99,
    chapter: 'ch01',
    snapshot: { stage: 'read', hypothesis: null, tried: [], temperature: null, challenges: [] },
  });
  await page.setInputFiles('#progress-file', {
    name: 'progress.json',
    mimeType: 'application/json',
    buffer: Buffer.from(newer),
  });
  const lang = await currentLang(page);
  await expect(page.locator('#progress-alert')).toHaveText(readI18n('ui', lang)['progress.newer']);
  await expect(page.locator('#progress-confirm')).toBeHidden();
  expect(await storedProgress(page)).toBe(before);
  await expectStage(page, 'bench');
  expectNoConsoleErrors(errors);
});

test('a double tap on Replace shows no error before the reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachBench(page);
  await openSheet(page);
  const save = page.locator('#progress-save');
  await save.scrollIntoViewIfNeeded();
  const [download] = await Promise.all([page.waitForEvent('download'), save.tap()]);
  const file = test.info().outputPath('progress.json');
  await download.saveAs(file);

  await chooseFile(page, file);
  await expect(page.locator('#progress-confirm')).toBeVisible();
  const [, alert] = await Promise.all([
    page.waitForEvent('load'),
    page.evaluate(() => {
      const replace = document.querySelector('#progress-replace');
      replace.click();
      replace.click();
      return document.querySelector('#progress-alert').textContent;
    }),
  ]);
  expect(alert).toBe('');
  await waitForGame(page);
  await expectStage(page, 'bench');
  expectNoConsoleErrors(errors);
});
