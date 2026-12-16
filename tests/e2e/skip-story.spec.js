import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { playHypothesis } from './helpers/journey.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage, waitForGame } from './helpers/game.js';

const SETTINGS_KEY = 'quantum-pocket.settings';
const PROGRESS_KEY = 'quantum-pocket.progress';
const STORY_SKIP = '#story-skip';

function uiTexts(lang) {
  const url = new URL(`../../i18n/ui.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  return page.evaluate(() => document.documentElement.lang);
}

async function openChapterAt(page, depth) {
  const lang = await openChapter(page);
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  return lang;
}

async function changeDepth(page, depth) {
  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await page.tap(`#depth-panel [data-depth="${depth}"]`);
  await expect(page.locator('#depth-panel')).toBeHidden();
}

async function seedChapterFive(page, depth) {
  await page.addInitScript(
    ({ settingsKey, progressKey, depth }) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(
        settingsKey,
        JSON.stringify({ version: 1, depth, sound: false, lang: 'en', motion: null }),
      );
      localStorage.setItem(
        progressKey,
        JSON.stringify({
          version: 1,
          chapter: 'ch05',
          snapshot: { stage: 'read', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [] },
        }),
      );
    },
    { settingsKey: SETTINGS_KEY, progressKey: PROGRESS_KEY, depth },
  );
}

test('researcher skips the story, plays chapter 1 and reaches How it went', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const lang = await openChapterAt(page, 'researcher');
  const ui = uiTexts(lang);

  await expect(page.locator(STORY_SKIP)).toBeVisible();
  await expect(page.locator(STORY_SKIP)).toHaveText(ui['action.skipStory']);
  await expect(page.locator('#chapter-action')).toHaveText(ui['action.known']);
  const atRead = await screen(page);
  expect(atRead.notebook.found).toContain('ch01/beckmann');
  expect(atRead.notebook.seen).not.toContain('ch01/beckmann');

  await page.tap(STORY_SKIP);
  await expectStage(page, 'hypotheses');
  const skipped = await screen(page);
  expect(skipped.notebook.found).toContain('ch01/beckmann');
  expect(skipped.notebook.seen).not.toContain('ch01/beckmann');

  await page.tap('#story-back');
  await expectStage(page, 'read');
  await expect(page.locator('#chapter-intro')).toBeVisible();

  await page.tap(STORY_SKIP);
  await expectStage(page, 'hypotheses');
  await playHypothesis(page, 'researcher', 'planck', 'line');
  expect((await screen(page)).verdict.holds).toBe(true);
  await page.tap('#chapter-action');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');

  await page.tap('#notebook-open');
  expect((await screen(page)).notebook.found).toContain('ch01/beckmann');
  expectNoConsoleErrors(errors);
});

for (const depth of ['explorer', 'enthusiast']) {
  test(`${depth} sees no skip in chapter 1`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openChapterAt(page, depth);

    await expectStage(page, 'read');
    await expect(page.locator(STORY_SKIP)).toHaveCount(0);
    await expect(page.locator('.story-skip')).toHaveCount(0);
    await expect(page.locator('#chapter-stage > div > *')).toHaveCount(4);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await expect(page.locator('#story-back')).toHaveCount(0);
    expectNoConsoleErrors(errors);
  });

  test(`${depth} sees no skip in chapter 5`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await seedChapterFive(page, depth);
    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.tap('#main-action');
    await expect.poll(async () => (await screen(page)).chapter).toBe('ch05');
    await expectStage(page, 'read');
    await expect(page.locator(STORY_SKIP)).toHaveCount(0);
    expectNoConsoleErrors(errors);
  });
}

test('researcher sees the skip in chapter 5', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedChapterFive(page, 'researcher');
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#main-action');
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch05');
  await expectStage(page, 'read');
  await expect(page.locator(STORY_SKIP)).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('switching depth after a skip keeps a coherent chapter', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapterAt(page, 'researcher');
  await page.tap(STORY_SKIP);
  await expectStage(page, 'hypotheses');

  await changeDepth(page, 'explorer');
  await expectStage(page, 'hypotheses');
  await expect(page.locator('.chapter-card[data-hypothesis]').first()).toBeVisible();

  await page.goBack();
  await expectStage(page, 'read');
  await expect(page.locator(STORY_SKIP)).toHaveCount(0);

  await changeDepth(page, 'researcher');
  await expect(page.locator(STORY_SKIP)).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('the skip is reachable and accessible', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openChapterAt(page, 'researcher');

  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page, 44);

  await page.setViewportSize({ width: 320, height: 640 });
  await setTextScale(page, 2);
  await expectNoHorizontalScroll(page);
  const box = await page.locator(STORY_SKIP).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);

  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await expectNoAxeViolations(page);
  await page.tap(STORY_SKIP);
  await expectStage(page, 'hypotheses');
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
