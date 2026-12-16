import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';

const DONE = { stage: 'history', hypothesis: 'planck', prediction: null, tried: ['planck'], temperature: 1500, challenges: [] };

const ui = (lang) => JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));
const readRepo = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

async function seedProgress(page, chapter, snapshot) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter, snapshot })]);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function injectSecondChapter(page) {
  const ch02Data = readRepo('data/chapters/ch01.json').replaceAll('ch01', 'ch02').replace('"year": 1900', '"year": 1905');
  await page.route('**/data/chapters/index.json', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify({ chapters: [{ id: 'ch01' }, { id: 'ch02' }] }) }),
  );
  await page.route('**/data/chapters/ch02.json', (route) => route.fulfill({ contentType: 'application/json', body: ch02Data }));
  for (const lang of ['it', 'en']) {
    const body = readRepo(`i18n/ch01.${lang}.json`).replaceAll('ch01', 'ch02');
    await page.route(`**/i18n/ch02.${lang}.json`, (route) => route.fulfill({ contentType: 'application/json', body }));
  }
}

async function chapterLabel(page, key, year) {
  const dict = ui(await page.evaluate(() => document.documentElement.lang));
  return dict['action.chapter'].replace('{action}', dict[key]).replace('{year}', String(year));
}

test('registry: the playable chapters are built from the index', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHome(page);
  await expect(page.locator('.timeline-card')).toHaveCount(11);
  await expect(page.locator('#chapter-entry-ch02')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch03')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch04')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch05')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch06')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch07')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch08')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch09')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch10')).toHaveCount(1);
  await expect(page.locator('#chapter-entry-ch11')).toHaveCount(1);
  await expect(page.locator('.timeline-next')).toHaveCount(0);
  await expect(page.locator('#chapter-entry')).toHaveClass(/recommended/);
  await expect(page.locator('#main-action')).toHaveText(await chapterLabel(page, 'action.start', 1900));
  expectNoConsoleErrors(errors);
});

test('registry: two chapters with no progress recommend ch01 and wait for ch02', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await injectSecondChapter(page);
  await openHome(page);
  await expect(page.locator('.timeline-card')).toHaveCount(2);
  await expect(page.locator('#chapter-entry')).toHaveClass(/recommended/);
  await expect(page.locator('#chapter-entry-ch02 .timeline-question')).toHaveClass(/waiting/);
  await expect(page.locator('#main-action')).toHaveText(await chapterLabel(page, 'action.start', 1900));
  await expect(page.locator('.timeline-next')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('registry: finished ch01 recommends ch02 and the main action opens it', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, 'ch01', DONE);
  await injectSecondChapter(page);
  await openHome(page);
  await expect(page.locator('#chapter-entry-ch02')).toHaveClass(/recommended/);
  await expect(page.locator('#chapter-entry-ch02 .timeline-question')).not.toHaveClass(/waiting/);
  await expect(page.locator('#main-action')).toHaveText(await chapterLabel(page, 'action.start', 1905));

  await Promise.all([page.waitForEvent('load'), page.tap('#main-action')]);
  await page.waitForFunction(() => Boolean(window.__game));
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch02');
  expectNoConsoleErrors(errors);
});

test('registry: the recommended card breathes unless reduced motion is requested', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await injectSecondChapter(page);
  await openHome(page);
  const card = page.locator('#chapter-entry');
  await expect(card).toHaveClass(/recommended/);
  await expect(card).toHaveCSS('animation-name', 'timeline-breathe');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
  await expect(card).toHaveCSS('animation-name', 'none');
  await expect(card).not.toHaveCSS('box-shadow', 'none');
  expectNoConsoleErrors(errors);
});
