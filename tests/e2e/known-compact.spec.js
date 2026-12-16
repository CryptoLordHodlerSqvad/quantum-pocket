import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { expectStage, screen, waitForGame } from './helpers/game.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const SETTINGS_KEY = 'quantum-pocket.settings';

const readJson = (name, lang) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.${lang}.json`, import.meta.url), 'utf8'));

function langOf(testInfo) {
  return testInfo.project.name.endsWith('-it') ? 'it' : 'en';
}

async function seed(page, depth) {
  const entries = [[SETTINGS_KEY, JSON.stringify({ version: 1, depth, sound: false, lang: null, motion: null })]];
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

test('the known lines take little height and a smaller type than the story', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer');
  await openCh04(page);
  const lines = page.locator('.chapter-known');
  await expect(lines).toHaveCount(2);
  const span = await lines.evaluateAll((elements) => {
    const rects = elements.map((element) => element.getBoundingClientRect());
    return Math.max(...rects.map((rect) => rect.bottom)) - Math.min(...rects.map((rect) => rect.top));
  });
  expect(span).toBeLessThanOrEqual(110);
  const sizes = await page.evaluate(() => [
    getComputedStyle(document.querySelector('.chapter-known')).fontSize,
    getComputedStyle(document.querySelector('#chapter-intro')).fontSize,
  ].map((size) => parseFloat(size)));
  expect(sizes[0]).toBeLessThan(sizes[1]);
  expectNoConsoleErrors(errors);
});

test('each known link is named by its title and is at least 44 px square', async ({ page }, testInfo) => {
  const errors = trackConsoleErrors(page);
  const ui = readJson('ui', langOf(testInfo));
  await seed(page, 'explorer');
  await openCh04(page);
  const links = page.locator('.chapter-known-link');
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    const title = await link.textContent();
    await expect(link).toHaveAttribute('aria-label', ui['intro.knownOpen'].replace('{title}', title));
    const box = await link.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expectNoConsoleErrors(errors);
});

test('the keyboard opens the known chapter ch03', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seed(page, 'explorer');
  await openCh04(page);
  const link = page.locator('.chapter-known-link').first();
  await link.focus();
  await Promise.all([page.waitForEvent('load'), page.keyboard.press('Enter')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch03');
  expectNoConsoleErrors(errors);
});
