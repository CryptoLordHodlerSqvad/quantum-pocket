import { test, expect } from './helpers/cards-test.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const MID = { stage: 'hypotheses', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [] };
const DONE = { stage: 'history', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [] };
const STATES = { version: 1, chapter: 'ch03', snapshot: MID, others: { ch01: { snapshot: DONE } } };

async function seedProgress(page, progress) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify(progress)]);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function tapAndReload(page, selector) {
  await Promise.all([page.waitForEvent('load'), page.tap(selector)]);
  await page.waitForFunction(() => Boolean(window.__game));
}

async function openSeededHome(page) {
  await seedProgress(page, STATES);
  await openHome(page);
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'done');
  await expect(page.locator('#chapter-entry-ch03')).toHaveAttribute('data-status', 'resume');
  await expect(page.locator('#chapter-entry-ch02')).toHaveAttribute('data-status', 'new');
}

async function openReadStage(page) {
  await tapAndReload(page, '#chapter-entry-ch02');
  await expectStage(page, 'read');
  await page.tap('[data-depth="explorer"]');
}

async function computed(page, selector, properties) {
  return page.locator(selector).first().evaluate((element, names) => {
    const style = getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);
}

async function statusTexts(page) {
  return [
    await page.locator('#chapter-entry .timeline-status').textContent(),
    await page.locator('#chapter-entry-ch02 .timeline-status').textContent(),
    await page.locator('#chapter-entry-ch03 .timeline-status').textContent(),
  ];
}

test('home wears Story', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openSeededHome(page);
  await expect(page.locator('#shell-menu')).toHaveAttribute('data-style', 'story');
  await expect(page.locator('#main-action')).toHaveAttribute('data-style', 'story');

  const title = await computed(page, '.home-title', ['font-family']);
  expect(title['font-family']).toContain('Newsreader');
  const year = await computed(page, '.timeline-year', ['font-family']);
  expect(year['font-family']).toContain('QP Mono');
  const shell = await computed(page, '#shell-menu', ['background-image']);
  expect(shell['background-image']).toContain('linear-gradient');

  await page.evaluate(() => window.scrollTo(0, 0));
  const bottom = await page.evaluate(() => Boolean(document.elementFromPoint(2, innerHeight - 2)?.closest('#shell-menu')));
  const top = await page.evaluate(() => Boolean(document.elementFromPoint(2, 2)?.closest('#shell-menu')));
  expect(bottom).toBe(true);
  expect(top).toBe(true);
  expectNoConsoleErrors(errors);
});

test('card states differ without colour', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openSeededHome(page);
  const fresh = await computed(page, '#chapter-entry-ch02', ['border-top-style']);
  const finished = await computed(page, '#chapter-entry', ['border-top-style', 'box-shadow']);
  const resume = await computed(page, '#chapter-entry-ch03', ['border-top-style', 'border-top-color', 'box-shadow']);
  const action = await computed(page, '#main-action', ['background-color']);

  expect(fresh['border-top-style']).toBe('dashed');
  expect(finished['border-top-style']).toBe('solid');
  expect(resume['border-top-style']).toBe('solid');
  expect(resume['box-shadow']).not.toBe(finished['box-shadow']);
  expect(resume['border-top-color']).toBe(action['background-color']);

  const texts = await statusTexts(page);
  expect(texts).toHaveLength(3);
  expect(new Set(texts).size).toBe(3);
  expectNoConsoleErrors(errors);
});

test('Resume keeps its size and place', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openSeededHome(page);
  const box = await page.locator('#main-action').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(56);
  const bottom = box.y + box.height;
  const viewport = await page.evaluate(() => innerHeight);
  expect(Math.abs(bottom - (viewport - 16))).toBeLessThanOrEqual(1);

  await tapAndReload(page, '#chapter-entry-ch02');
  await expectStage(page, 'read');
  await expect(page.locator('#main-action')).not.toHaveAttribute('data-style', 'story');
  expectNoConsoleErrors(errors);
});

test('introduction and hypotheses wear Story', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHome(page);
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'story');

  await page.tap('[data-depth="explorer"]');
  const year = await computed(page, '#chapter-year', ['font-family', 'color', 'border-top-color']);
  expect(year['font-family']).toContain('QP Mono');
  expect(year.color).toBe(year['border-top-color']);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'story');
  expectNoConsoleErrors(errors);
});

for (const colorScheme of ['light', 'dark']) {
  test(`axe is clean on the Story home and read stage in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.emulateMedia({ colorScheme });
    await openSeededHome(page);
    await expectNoAxeViolations(page);
    await openReadStage(page);
    await expectNoAxeViolations(page);
    expectNoConsoleErrors(errors);
  });
}

test('reflow at 320 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openSeededHome(page);
  await setTextScale(page, 2);
  await expectNoHorizontalScroll(page);
  await expectTargetsAtLeast(page, 44);

  await openReadStage(page);
  const chapter = await page.locator('#chapter').evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(chapter.scrollWidth).toBeLessThanOrEqual(chapter.clientWidth);
  expectNoConsoleErrors(errors);
});

test('reduced motion stops the recommended card breathing', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeededHome(page);
  const card = await computed(page, '#chapter-entry-ch03', ['animation-name', 'border-top-style']);
  expect(card['animation-name']).toBe('none');
  expect(card['border-top-style']).toBe('solid');
  expectNoConsoleErrors(errors);
});
