import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { screen, expectStage } from './helpers/game.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const SETTINGS_KEY = 'quantum-pocket.settings';
const DEPTHS = ['explorer', 'enthusiast', 'researcher'];

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const ui = (lang) => readJson(`../../i18n/ui.${lang}.json`);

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

async function openHome(page, depth) {
  await seedStorage(page, [[SETTINGS_KEY, settingsFor(depth)]]);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

for (const depth of DEPTHS) {
  test(`home at ${depth} says what the game is and where the first card is`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    await openHome(page, depth);

    const what = page.locator('#home-what');
    await expect(what).toBeVisible();
    await expect(what).toHaveText(ui(lang)['home.what']);
    const whatBox = await what.boundingBox();
    const entryBox = await page.locator('#chapter-entry').boundingBox();
    expect(whatBox.y).toBeLessThan(entryBox.y);

    if (depth === 'explorer') {
      await expect(page.locator('#home-order')).toBeVisible();
      await expect(page.locator('#home-story')).toBeHidden();
    } else {
      await expect(page.locator('#home-story')).toBeVisible();
      await expect(page.locator('#home-story')).toHaveText(ui(lang)['home.story']);
      await expect(page.locator('#home-order')).toBeHidden();
    }
    expectNoConsoleErrors(errors);
  });
}

for (const size of [
  { width: 360, height: 780 },
  { width: 390, height: 844 },
]) {
  test(`the bottom button does not cover a timeline card at ${size.width}x${size.height}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize(size);
    await openHome(page, 'explorer');
    await expect(page.locator('#main-action')).toBeVisible();

    const top = (await page.locator('#main-action').boundingBox()).y;
    const above = await page.evaluate(([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      return hit.closest('.timeline-card') === null;
    }, [size.width / 2, top - 6]);
    expect(above).toBe(true);

    const centreHit = await page.evaluate(() => {
      const box = document.getElementById('main-action').getBoundingClientRect();
      return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2).id;
    });
    expect(centreHit).toBe('main-action');
    expectNoConsoleErrors(errors);
  });
}

test('the first screen is clean in light and dark, with targets and no overflow at 320 px and 200 %', async ({ page }, testInfo) => {
  const lang = langOf(testInfo);
  const errors = trackConsoleErrors(page);
  await openHome(page, 'explorer');

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await expectTargetsAtLeast(page, 44);

  await page.setViewportSize({ width: 320, height: 844 });
  await setTextScale(page, 2);
  await expect(page.locator('#home-what')).toHaveText(ui(lang)['home.what']);
  const box = await page.locator('#home-what').boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expectNoConsoleErrors(errors);
});

async function openFirstChapter(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
}

test('the read stage names the depth its main button confirms, with the note above the band', async ({ page }, testInfo) => {
  const lang = langOf(testInfo);
  const errors = trackConsoleErrors(page);
  await openFirstChapter(page);

  await expect(page.locator('#chapter-action')).toHaveText(ui(lang)['action.playAs'].replace('{depth}', ui(lang)['depth.explorer']));
  await expect(page.locator('.depth-note')).toHaveText(ui(lang)['depth.change']);
  const noteBox = await page.locator('.depth-note').boundingBox();
  const actionBox = await page.locator('#chapter-action').boundingBox();
  expect(noteBox.y + noteBox.height).toBeLessThanOrEqual(actionBox.y);
  const noteBeforeCards = await page.evaluate(() => {
    const note = document.querySelector('.depth-note');
    const card = document.querySelector('.depth-card');
    return Boolean(note.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(noteBeforeCards).toBe(true);
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.emulateMedia({ colorScheme: 'light' });
  expectNoConsoleErrors(errors);
});

test('tapping a depth card turns the main button into "What was known"', async ({ page }, testInfo) => {
  const lang = langOf(testInfo);
  const errors = trackConsoleErrors(page);
  await openFirstChapter(page);

  await page.tap('[data-depth="enthusiast"]');
  await expect(page.locator('#chapter-action')).toHaveText(ui(lang)['action.known']);
  expectNoConsoleErrors(errors);
});
