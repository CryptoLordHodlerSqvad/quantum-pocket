import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';
import { waitForGame } from './helpers/journey.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';

const DONE = { stage: 'explore', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [], finished: true };
const MID = { stage: 'bench', hypothesis: null, tried: [], temperature: null, challenges: [] };

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const ui = (lang) => readJson(`../../i18n/ui.${lang}.json`);
const yearOf = (id) => readJson(`../../data/chapters/${id}.json`).year;

function langOf(testInfo) {
  return testInfo.project.name.endsWith('-it') ? 'it' : 'en';
}

async function seedSave(page, save) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, ...save })]);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

test('home recommends the next unfinished chapter when several are saved', async ({ page }, testInfo) => {
  const lang = langOf(testInfo);
  const errors = trackConsoleErrors(page);
  await seedSave(page, {
    chapter: 'ch03',
    snapshot: DONE,
    others: { ch01: { snapshot: DONE }, ch02: { snapshot: DONE } },
  });
  await openHome(page);

  const recommended = page.locator('.timeline-card.recommended');
  await expect(recommended).toHaveCount(1);
  await expect(recommended).toHaveAttribute('data-chapter', 'ch04');
  for (const id of ['chapter-entry', 'chapter-entry-ch02', 'chapter-entry-ch03']) {
    await expect(page.locator(`#${id}`)).toHaveAttribute('data-status', 'done');
  }
  await expect(page.locator('#main-action')).toContainText(String(yearOf('ch04')));
  await expect(page.locator('#main-action')).toContainText(ui(lang)['action.start']);

  await Promise.all([page.waitForEvent('load'), page.tap('#main-action')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch04');
  expectNoConsoleErrors(errors);
});

test('home resumes the saved chapter that is in progress', async ({ page }, testInfo) => {
  const lang = langOf(testInfo);
  const errors = trackConsoleErrors(page);
  await seedSave(page, {
    chapter: 'ch01',
    snapshot: DONE,
    others: { ch02: { snapshot: MID } },
  });
  await openHome(page);

  await expect(page.locator('.timeline-card.recommended')).toHaveAttribute('data-chapter', 'ch02');
  await expect(page.locator('#main-action')).toContainText(String(yearOf('ch02')));
  await expect(page.locator('#main-action')).toContainText(ui(lang)['action.resume']);
  expectNoConsoleErrors(errors);
});
