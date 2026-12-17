import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';
import { shown } from './helpers/terms.js';
import { seedMet } from './helpers/met.js';

function chapterTexts(lang) {
  const url = new URL(`../../i18n/ch01.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

function uiTexts(lang) {
  const url = new URL(`../../i18n/ui.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  return page.evaluate(() => document.documentElement.lang);
}

test('first opening shows the depth cards; the choice persists after reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  const lang = await openChapter(page);
  const texts = chapterTexts(lang);

  await expect(page.locator('.depth-card')).toHaveCount(3);
  const cardsBeforeIntro = await page.evaluate(() => {
    const intro = document.getElementById('chapter-intro');
    const cards = document.querySelector('.depth-cards');
    return Boolean(cards.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(cardsBeforeIntro).toBe(true);
  await page.tap('[data-depth="researcher"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await expect(page.locator('#chapter-intro')).toHaveText(shown(texts['ch01.intro'].researcher));

  await page.reload();
  await openChapter(page);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await expect(page.locator('#chapter-intro')).toHaveText(shown(texts['ch01.intro'].researcher));
  expectNoConsoleErrors(errors);
});

test('changing the depth keeps the stage and applies at once', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  const lang = await openChapter(page);
  const texts = chapterTexts(lang);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await page.tap('[data-depth="enthusiast"]');
  await expect(page.locator('#depth-panel')).toBeHidden();
  await expectStage(page, 'hypotheses');
  const firstBody = page.locator('.chapter-card').first().locator('p').first();
  await expect(firstBody).toHaveText(shown(texts['ch01.hypothesis.wien'].enthusiast));
  expectNoConsoleErrors(errors);
});

test('going back with the depth panel open closes it with the chapter', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);

  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expect(page.locator('#depth-panel')).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('the qubit screen follows the depth chosen in the chapter', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedMet(page);
  await page.goto('./?seed=7');
  const [, lang] = await Promise.all([page.waitForEvent('load'), openChapter(page)]);
  const ui = uiTexts(lang);

  await page.tap('[data-depth="researcher"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');

  await page.locator('#qubit-entry').scrollIntoViewIfNeeded();
  await page.tap('#qubit-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('qubit');
  await expect(page.locator('#qubit-explain')).toHaveText(ui['qubit.explain'].researcher);
  expectNoConsoleErrors(errors);
});

test('the depth cards of chapter 1 show its own sample sentences', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  const lang = await openChapter(page);
  const texts = chapterTexts(lang);

  await expect(page.locator('.depth-card')).toHaveCount(3);
  await expect(page.locator('.depth-card').first()).toContainText(texts['ch01.depthSample'].explorer);
  await expect(page.locator('.depth-card').nth(2)).toContainText(texts['ch01.depthSample'].researcher);
  expectNoConsoleErrors(errors);
});
