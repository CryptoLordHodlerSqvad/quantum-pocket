import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { screen, waitForGame } from './helpers/game.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';
const DEPTHS = ['explorer', 'enthusiast', 'researcher'];

const DONE = { stage: 'explore', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [], finished: true };
const MID = { stage: 'bench', hypothesis: null, tried: [], temperature: null, challenges: [] };

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const ui = (lang) => readJson(`../../i18n/ui.${lang}.json`);
const yearOf = (id) => readJson(`../../data/chapters/${id}.json`).year;
const CHAPTER_IDS = readJson('../../data/chapters/index.json').chapters.map(({ id }) => id);

function langOf(testInfo) {
  return testInfo.project.name.endsWith('-it') ? 'it' : 'en';
}

function settingsFor(depth) {
  return { version: 1, depth, sound: true, lang: null, motion: null, benchView: null };
}

async function seedStorage(page, entries) {
  await page.addInitScript((pairs) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      for (const [key, value] of pairs) localStorage.setItem(key, value);
    }
  }, entries.map(([key, value]) => [key, JSON.stringify(value)]));
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

for (const depth of DEPTHS) {
  test(`home at ${depth} with a fresh save shows the order hint only for explorer`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    await seedStorage(page, [[SETTINGS_KEY, settingsFor(depth)]]);
    await openHome(page);

    if (depth === 'explorer') {
      await expect(page.locator('#chapter-entry')).toHaveClass(/recommended/);
      await expect(page.locator('#home-order')).toBeVisible();
      await expect(page.locator('#home-order')).toHaveText(ui(lang)['home.order']);
    } else {
      await expect(page.locator('.timeline-card.recommended')).toHaveCount(0);
      await expect(page.locator('.timeline-question.waiting')).toHaveCount(0);
      await expect(page.locator('#home-order')).toBeHidden();
    }
    await expect(page.locator('#main-action')).toContainText(ui(lang)['action.start']);
    await expect(page.locator('#main-action')).toContainText(String(yearOf('ch01')));
    expectNoConsoleErrors(errors);
  });

  test(`home at ${depth} resumes the chapter in progress`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    await seedStorage(page, [
      [SETTINGS_KEY, settingsFor(depth)],
      [PROGRESS_KEY, { version: 1, chapter: 'ch03', snapshot: MID, others: { ch01: { snapshot: DONE } } }],
    ]);
    await openHome(page);

    if (depth === 'explorer') {
      await expect(page.locator('#chapter-entry-ch03')).toHaveClass(/recommended/);
    } else {
      await expect(page.locator('.timeline-card.recommended')).toHaveCount(0);
    }
    await expect(page.locator('#main-action')).toContainText(ui(lang)['action.resume']);
    await expect(page.locator('#main-action')).toContainText(String(yearOf('ch03')));
    expectNoConsoleErrors(errors);
  });

  test(`home at ${depth} opens the explore action once every chapter is done`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    const others = Object.fromEntries(
      CHAPTER_IDS.filter((id) => id !== 'ch11').map((id) => [id, { snapshot: DONE }]),
    );
    await seedStorage(page, [
      [SETTINGS_KEY, settingsFor(depth)],
      [PROGRESS_KEY, { version: 1, chapter: 'ch11', snapshot: DONE, others }],
    ]);
    await openHome(page);

    await expect(page.locator('#journey-entry')).toBeVisible();
    await expect(page.locator('#main-action')).toContainText(ui(lang)['action.explore']);
    await expect(page.locator('#main-action')).toContainText(String(yearOf('ch11')));
    if (depth === 'explorer') await expect(page.locator('#home-order')).toBeVisible();
    expectNoConsoleErrors(errors);
  });
}

test('enthusiast opens every chapter card, nothing is locked', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedStorage(page, [[SETTINGS_KEY, settingsFor('enthusiast')]]);
  await openHome(page);

  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch05')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch05');
  expectNoConsoleErrors(errors);
});

test('changing the depth on chapter 1 repaints the home', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHome(page);
  await expect(page.locator('#chapter-entry')).toHaveClass(/recommended/);

  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('[data-depth="researcher"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry')).toBeVisible();

  await expect(page.locator('.timeline-card.recommended')).toHaveCount(0);
  await expect(page.locator('#home-order')).toBeHidden();
  const raw = await page.evaluate((key) => localStorage.getItem(key), PROGRESS_KEY);
  expect([undefined, 'ch01']).toContain(JSON.parse(raw ?? '{}').chapter);
  expectNoConsoleErrors(errors);
});

test('explorer home is clean in light and dark, with targets and no overflow at 320 px and 200 %', async ({ page }, testInfo) => {
  const lang = langOf(testInfo);
  const errors = trackConsoleErrors(page);
  await seedStorage(page, [[SETTINGS_KEY, settingsFor('explorer')]]);
  await openHome(page);

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await expectTargetsAtLeast(page, 44);

  await page.setViewportSize({ width: 320, height: 844 });
  await setTextScale(page, 2);
  await expect(page.locator('#home-order')).toHaveText(ui(lang)['home.order']);
  const box = await page.locator('#home-order').boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expectNoConsoleErrors(errors);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the recommended card does not animate', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await seedStorage(page, [[SETTINGS_KEY, settingsFor('explorer')]]);
    await openHome(page);
    await expect(page.locator('#chapter-entry')).toHaveClass(/recommended/);
    await expect(page.locator('#chapter-entry')).toHaveCSS('animation-name', 'none');
    expectNoConsoleErrors(errors);
  });
});
