import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';
import { byPerson, createNotebook, pages } from '../../src/game/notebook.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

function readCh01() {
  return JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
}

function personOf(chapter, id) {
  const page = pages(chapter, createNotebook()).find((entry) => entry.anecdote.id === id);
  return byPerson([page])[0].person;
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

async function openAndBack(page) {
  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#notebook-panel')).toBeHidden();
}

async function dotAnimation(page) {
  return page.locator('.notebook-dot').evaluate((node) => getComputedStyle(node).animationName);
}

test('the dot lights only for a page just added and names its person', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const chapter = readCh01();
  const beckmann = personOf(chapter, 'beckmann');
  const rubens = personOf(chapter, 'rock-salt-plate');

  await openChapter(page);
  await expect(page.locator('.notebook-dot')).toBeVisible();
  expect((await screen(page)).notebook.dot).toBe(true);
  expect(await page.locator('#notebook-open').getAttribute('aria-label')).toContain(beckmann);

  await openAndBack(page);
  await expect(page.locator('.notebook-dot')).toBeHidden();
  expect((await screen(page)).notebook.dot).toBe(false);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="rayleighJeans"] button');
  await expectStage(page, 'bench');
  await expect(page.locator('.notebook-dot')).toBeVisible();
  expect(await page.locator('#notebook-open').getAttribute('aria-label')).toContain(rubens);
  await expect(page.locator('#notebook-live')).toContainText(rubens);

  await openAndBack(page);
  await expect(page.locator('.notebook-dot')).toBeHidden();

  await assembleBench(page);
  await page.tap('[data-choice]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await expect(page.locator('.notebook-dot')).toBeHidden();
  expect((await screen(page)).notebook.dot).toBe(false);
  expectNoConsoleErrors(errors);
});

test('the dot does not pulse with reduced motion', async ({ page, context }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openChapter(page);
  await expect(page.locator('.notebook-dot')).toBeVisible();
  expect(await dotAnimation(page)).toBe('none');

  const other = await context.newPage();
  const otherErrors = trackConsoleErrors(other);
  await other.emulateMedia({ reducedMotion: 'no-preference' });
  await openChapter(other);
  await expect(other.locator('.notebook-dot')).toBeVisible();
  expect(await dotAnimation(other)).toBe('notebook-dot-pulse');
  expectNoConsoleErrors(errors);
  expectNoConsoleErrors(otherErrors);
});
