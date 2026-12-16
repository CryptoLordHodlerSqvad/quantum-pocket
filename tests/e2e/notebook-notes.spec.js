import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';
import { byPerson, createNotebook, pages } from '../../src/game/notebook.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';

function readChapter(id) {
  return JSON.parse(readFileSync(new URL(`../../data/chapters/${id}.json`, import.meta.url), 'utf8'));
}

function personsOf(chapter) {
  return byPerson(pages(chapter, createNotebook())).map((group) => group.person);
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

async function openNotebook(page) {
  await openChapter(page);
  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
}

async function seedFinishedCh03(page) {
  const snapshot = {
    stage: 'history',
    hypothesis: 'thomson',
    prediction: null,
    tried: ['thomson', 'rutherford'],
    temperature: null,
    challenges: [],
    finished: true,
  };
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter: 'ch03', snapshot })]);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  await page.tap('#chapter-entry-ch03');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
}

async function expectSelected(page, index) {
  const tabs = page.locator('[role="tab"]');
  const flags = await tabs.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-selected')));
  expect(flags).toEqual(flags.map((_, i) => String(i === index)));
  const controls = await tabs.nth(index).getAttribute('aria-controls');
  await expect(page.locator(`#${controls}`)).toBeVisible();
  await expect(page.locator('[role="tabpanel"]:visible')).toHaveCount(1);
}

test('the notebook wears Notes over the Story introduction', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNotebook(page);
  const persons = personsOf(readChapter('ch01'));

  await expect(page.locator('#notebook-panel')).toHaveAttribute('data-style', 'notes');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'story');
  await expect(page.locator('[role="tab"]')).toHaveText(persons);
  expect((await screen(page)).notebook.persons).toEqual(persons);
  expect((await screen(page)).notebook.tab).toBe(persons[0]);
  await expect(page.locator('[role="tabpanel"]:visible')).toHaveCount(1);
  await expect(page.locator('.notebook-formula')).toHaveAttribute('aria-hidden', 'true');

  const source = await page
    .locator('.notebook-page:not(.notebook-silhouette) .chapter-source')
    .first()
    .evaluate((node) => getComputedStyle(node).fontFamily);
  expect(source).toContain('QP Mono');
  const handwriting = await page
    .locator('.notebook-silhouette p')
    .first()
    .evaluate((node) => getComputedStyle(node).fontFamily);
  expect(handwriting).toContain('Caveat');

  const panelBackground = await page.locator('#notebook-panel').evaluate((node) => getComputedStyle(node).backgroundColor);
  const listBackground = await page.locator('.notebook-list').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(panelBackground).not.toBe(listBackground);
  expectNoConsoleErrors(errors);
});

test('tabs are a tablist reached by keyboard', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNotebook(page);
  const tabs = page.locator('[role="tab"]');
  const last = personsOf(readChapter('ch01')).length - 1;

  for (const box of await tabs.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height))) {
    expect(box).toBeGreaterThanOrEqual(44);
  }

  await tabs.nth(0).focus();
  await page.keyboard.press('ArrowRight');
  await expectSelected(page, 1);
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-tab-1');
  await page.keyboard.press('ArrowLeft');
  await expectSelected(page, 0);
  await page.keyboard.press('ArrowLeft');
  await expectSelected(page, last);
  await page.keyboard.press('Home');
  await expectSelected(page, 0);
  await page.keyboard.press('End');
  await expectSelected(page, last);

  await tabs.nth(1).tap();
  await expectSelected(page, 1);
  expectNoConsoleErrors(errors);
});

test('focus stays inside the open notebook', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNotebook(page);

  await page.locator('#notebook-close').focus();
  await page.keyboard.press('Tab');
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-tab-0');
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-close');

  await page.goBack();
  await expect(page.locator('#notebook-panel')).toBeHidden();
  await expect.poll(() => page.evaluate(() => document.activeElement.id)).toBe('notebook-open');
  expectNoConsoleErrors(errors);
});

for (const colorScheme of ['light', 'dark']) {
  test(`every person tab of ch03 is clean in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    const chapter = readChapter('ch03');
    await page.emulateMedia({ colorScheme });
    await seedFinishedCh03(page);
    await page.tap('#notebook-open');
    await expect(page.locator('#notebook-panel')).toBeVisible();

    const total = chapter.anecdotes.length;
    await expect(page.locator('#notebook-count')).toHaveText(new RegExp(`^${total}\\D+${total}$`));

    const tabs = page.locator('[role="tab"]');
    const persons = personsOf(chapter);
    await expect(tabs).toHaveCount(persons.length);
    for (let index = 0; index < persons.length; index++) {
      await tabs.nth(index).tap();
      await expectSelected(page, index);
      await expectNoAxeViolations(page);
    }
    expectNoConsoleErrors(errors);
  });
}

test('the notebook reflows at 320 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openNotebook(page);
  await setTextScale(page, 2);
  await expectNoHorizontalScroll(page);

  const list = await page.locator('.notebook-list').evaluate((node) => ({
    scrollWidth: node.scrollWidth,
    clientWidth: node.clientWidth,
  }));
  expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);

  const close = page.locator('#notebook-close');
  await close.scrollIntoViewIfNeeded();
  const box = await close.boundingBox();
  const viewport = page.viewportSize();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  await expectTargetsAtLeast(page, 44);
  expectNoConsoleErrors(errors);
});
