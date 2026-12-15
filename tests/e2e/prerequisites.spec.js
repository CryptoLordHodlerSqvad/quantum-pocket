import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectInsideChapter,
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectStage, screen, waitForGame } from './helpers/game.js';
import { shown } from './helpers/terms.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';
const DEPTHS = ['explorer', 'enthusiast', 'researcher'];
const DONE = { stage: 'explore', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [], finished: true };

const readJson = (name, lang) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.${lang}.json`, import.meta.url), 'utf8'));

function langOf(testInfo) {
  return testInfo.project.name.endsWith('-it') ? 'it' : 'en';
}

async function seed(page, depth, progress) {
  const entries = [[SETTINGS_KEY, JSON.stringify({ version: 1, depth, sound: false, lang: null, motion: null })]];
  if (progress) entries.push([PROGRESS_KEY, JSON.stringify({ version: 1, ...progress })]);
  await page.addInitScript((pairs) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      for (const [key, value] of pairs) localStorage.setItem(key, value);
    }
  }, entries);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function openCh04(page) {
  await openHome(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch04')]);
  await waitForGame(page);
  await expectStage(page, 'read');
}

for (const depth of DEPTHS) {
  test(`ch04 names the known prerequisite ch03 at ${depth} depth`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    const ui = readJson('ui', lang);
    const idea = readJson('ch04', lang)['ch04.known.ch03'][depth];
    const title = shown(readJson('ch03', lang)['ch03.title']);
    await seed(page, depth, null);
    await openCh04(page);
    const lines = page.locator('.chapter-known');
    await expect(lines).toHaveCount(2);
    await expect(lines.first()).toContainText(ui['intro.known'].replace('{idea}', idea));
    const link = lines.first().locator('.chapter-known-link');
    await expect(link).toHaveAttribute('data-chapter', 'ch03');
    await expect(link).toHaveText(title);
    expectNoConsoleErrors(errors);
  });
}

test('ch04 hides the line for a prerequisite that is finished', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer', {
    chapter: 'ch02',
    snapshot: DONE,
    others: { ch01: { snapshot: DONE }, ch03: { snapshot: DONE } },
  });
  await openCh04(page);
  await expect(page.locator('.chapter-known')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('ch04 keeps only the unfinished prerequisite when ch01 is done', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer', { chapter: 'ch01', snapshot: DONE });
  await openCh04(page);
  const lines = page.locator('.chapter-known');
  await expect(lines).toHaveCount(1);
  await expect(lines.first().locator('.chapter-known-link')).toHaveAttribute('data-chapter', 'ch03');
  expectNoConsoleErrors(errors);
});

test('chapter 1 has no known line', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer', null);
  await openHome(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry')]);
  await waitForGame(page);
  await expectStage(page, 'read');
  await expect(page.locator('.chapter-known')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('tapping the known chapter name opens ch03', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer', null);
  await openCh04(page);
  await Promise.all([page.waitForEvent('load'), page.locator('.chapter-known-link').first().tap()]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch03');
  expectNoConsoleErrors(errors);
});

for (const colorScheme of ['light', 'dark']) {
  test(`ch04 known line passes axe and touch targets in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.emulateMedia({ colorScheme });
    await seed(page, 'explorer', null);
    await openCh04(page);
    await expectNoAxeViolations(page);
    await expectTargetsAtLeast(page, 44);
    expectNoConsoleErrors(errors);
  });
}

test('ch04 known line stays inside the chapter at 320 px and 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer', null);
  await openCh04(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await setTextScale(page, 2);
  await expect(page.locator('.chapter-known')).toHaveCount(2);
  await expectInsideChapter(page);
  expectNoConsoleErrors(errors);
});
