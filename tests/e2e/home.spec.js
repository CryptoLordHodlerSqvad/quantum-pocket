import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { chapterAction } from './helpers/journey.js';
import { screen, expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';

const MID = { stage: 'bench', hypothesis: 'planck', tried: [], temperature: null, challenges: [], bench: { source: 'cavity' } };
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

async function boxOf(page, selector) {
  return page.locator(selector).evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return { top, bottom };
  });
}

async function mainActionText(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return ui(lang);
}

test('home: first start shows the start action above the labs and opens the read stage', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHome(page);
  const dictionary = await mainActionText(page);
  await expect(page.locator('#main-action')).toHaveText(chapterAction(dictionary, 'action.start', 1900));

  await expect(page.locator('#home-labs')).toHaveCount(0);
  await expect(page.locator('#lab-entry')).toBeHidden();
  await expect(page.locator('#qubit-entry')).toBeHidden();
  await page.evaluate(() => document.scrollingElement.scrollTo(0, document.scrollingElement.scrollHeight));
  const action = await boxOf(page, '#main-action');
  const card = await boxOf(page, '#chapter-entry');
  expect(card.bottom).toBeLessThanOrEqual(action.top - 8);

  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  await page.tap('#main-action');
  await expectStage(page, 'read');
  expectNoConsoleErrors(errors);
});

test('home: halfway the main action resumes the saved stage', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, MID);
  await openHome(page);
  const dictionary = await mainActionText(page);
  await expect(page.locator('#main-action')).toHaveText(chapterAction(dictionary, 'action.resume', 1900));
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'resume');

  await page.tap('#main-action');
  await expectStage(page, 'bench');
  expectNoConsoleErrors(errors);
});

test('home: finished chapter 1 recommends chapter 2 in the main action', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  const dictionary = await mainActionText(page);
  await expect(page.locator('#main-action')).toHaveText(chapterAction(dictionary, 'action.start', 1916));
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'done');
  expectNoConsoleErrors(errors);
});

test('home: after chapter 1 the main action opens chapter 2 and chapter 1 stays finished', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#main-action')]);
  await page.waitForFunction(() => Boolean(window.__game));
  await expectStage(page, 'read');
  expect((await screen(page)).chapter).toBe('ch02');
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('#chapter-back');
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'done');
  await expect(page.locator('#chapter-entry-ch02')).toHaveAttribute('data-status', 'resume');
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), PROGRESS_KEY);
  expect(saved.chapter).toBe('ch02');
  expect(saved.others.ch01.snapshot.stage).toBe('history');
  expectNoConsoleErrors(errors);
});

test('home: finished the chapter card also explores the chapter', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  await page.tap('#chapter-entry');
  await expectStage(page, 'explore');
  expect((await screen(page)).screen).toBe('chapter');
  expectNoConsoleErrors(errors);
});
