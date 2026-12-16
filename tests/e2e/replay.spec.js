import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { chapterAction } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { PROGRESS_KEY } from '../../src/state/progress.js';
import { expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const DONE = { stage: 'history', hypothesis: 'planck', prediction: null, tried: ['planck'], temperature: 1500, challenges: [] };

const ui = (lang) => JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));

async function seedProgress(page, snapshot) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter: 'ch01', snapshot })]);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function dictionaryOf(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return ui(lang);
}

async function storedProgress(page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), PROGRESS_KEY);
}

async function gameState(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

test('a finished chapter stays finished after a visit to explore', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  const dictionary = await dictionaryOf(page);

  await page.tap('#chapter-entry');
  await expectStage(page, 'explore');
  await page.tap('#chapter-back');
  await expect.poll(async () => (await gameState(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'done');
  await expect(page.locator('#main-action')).toHaveText(chapterAction(dictionary, 'action.start', 1916));

  const { chapter, snapshot } = await storedProgress(page);
  expect(chapter).toBe('ch01');
  expect(snapshot.finished).toBe(true);
  expect(snapshot.stage).toBe('explore');
  expectNoConsoleErrors(errors);
});

test('play again restarts from the first stage and the home shows the replay', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  const dictionary = await dictionaryOf(page);

  await page.tap('#chapter-entry');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect(page.locator('#chapter-replay')).toHaveText(dictionary['action.replay']);
  await page.tap('#chapter-replay');
  await expectStage(page, 'read');
  expect((await gameState(page)).tried).toEqual([]);

  await page.tap('#chapter-back');
  await expect.poll(async () => (await gameState(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'again');
  await expect(page.locator('#main-action')).toHaveText(chapterAction(dictionary, 'action.resume', 1900));
  await expect(page.locator('#chapter-entry .timeline-step.done')).toHaveCount(3);

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'again');

  await page.tap('#main-action');
  await expectStage(page, 'read');
  expectNoConsoleErrors(errors);
});
