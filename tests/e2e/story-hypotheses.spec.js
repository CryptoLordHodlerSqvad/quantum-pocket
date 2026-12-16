import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { screen, expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const CHAPTERS = JSON.parse(readFileSync(new URL('../../data/chapters/index.json', import.meta.url), 'utf8')).chapters.map(
  ({ id }) => id,
);

const hypothesesSnapshot = (tried = []) => ({
  stage: 'hypotheses', hypothesis: null, prediction: null, tried, temperature: null, challenges: [],
});
const historySnapshot = () => ({
  stage: 'history', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [], finished: true,
});

async function seedProgress(page, chapter, snapshot) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter, snapshot })]);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function openHypotheses(page, chapter, tried) {
  await seedProgress(page, chapter, hypothesesSnapshot(tried));
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  expect((await screen(page)).chapter).toBe(chapter);
}

async function openHistoryOf(page, chapter) {
  await seedProgress(page, chapter, historySnapshot());
  await page.tap(chapter === 'ch01' ? '#chapter-entry' : `#chapter-entry-${chapter}`);
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  expect((await screen(page)).chapter).toBe(chapter);
}

async function computed(page, selector, properties) {
  return page.locator(selector).first().evaluate((element, names) => {
    const style = getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name)]));
  }, properties);
}

async function expectThumbsDrawn(page) {
  const thumbs = page.locator('.chapter-card .chart-thumb');
  const count = await thumbs.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    await thumbs.nth(index).scrollIntoViewIfNeeded();
    expect((await thumbs.nth(index).boundingBox()).width).toBeGreaterThan(100);
  }
}

async function expectChapterReflow(page) {
  const chapter = await page.locator('#chapter').evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(chapter.scrollWidth).toBeLessThanOrEqual(chapter.clientWidth);
  await expectTargetsAtLeast(page, 44);
}

for (const id of CHAPTERS) {
  test(`hypotheses of ${id} wear Story`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openHypotheses(page, id);
    await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'story');
    expect(await page.locator('.chapter-card').count()).toBeGreaterThan(0);
    const card = await computed(page, '.chapter-card', ['border-top-style', 'border-top-width', 'background-color']);
    expect(card['border-top-style']).toBe('solid');
    expect(card['border-top-width']).toBe('2px');
    expect(card['background-color']).not.toBe('rgba(0, 0, 0, 0)');
    const source = await computed(page, '.chapter-card .chapter-source', ['font-family']);
    expect(source['font-family']).toContain('QP Mono');
    await expectThumbsDrawn(page);
    expectNoConsoleErrors(errors);
  });

  test(`How it went of ${id} wears Story`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openHistoryOf(page, id);
    await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'story');
    const history = await computed(page, '.chapter-history', ['border-top-width']);
    expect(history['border-top-width']).toBe('2px');
    const source = await computed(page, '.chapter-history .chapter-source', ['font-family']);
    expect(source['font-family']).toContain('QP Mono');
    expectNoConsoleErrors(errors);
  });
}

test('a tested hypothesis is dashed and stamped', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHypotheses(page, 'ch01', ['wien']);
  await expect(page.locator('.chapter-card[data-hypothesis="wien"]')).toHaveClass(/discarded/);
  const card = await computed(page, '.chapter-card[data-hypothesis="wien"]', ['border-top-style', 'opacity']);
  expect(card['border-top-style']).toBe('dashed');
  expect(card.opacity).toBe('1');
  await expect(page.locator('.chapter-card[data-hypothesis="wien"] .chapter-stamp')).toBeVisible();
  const stamp = await computed(page, '.chapter-card[data-hypothesis="wien"] .chapter-stamp', [
    'border-top-width',
    'animation-name',
  ]);
  expect(stamp['border-top-width']).toBe('2px');
  expect(stamp['animation-name']).toBe('none');
  const untested = await computed(page, '.chapter-card:not(.discarded)', ['border-top-style']);
  expect(untested['border-top-style']).toBe('solid');
  expectNoConsoleErrors(errors);
});

test('the stage after the hypotheses leaves Story', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHypotheses(page, 'ch01');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'lab');
  expectNoConsoleErrors(errors);
});

for (const colorScheme of ['light', 'dark']) {
  test(`axe is clean on ch03 hypotheses in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.emulateMedia({ colorScheme });
    await openHypotheses(page, 'ch03');
    await expect(page.locator('#character')).toBeVisible();
    await expectNoAxeViolations(page);
    expectNoConsoleErrors(errors);
  });

  test(`axe is clean on ch03 How it went in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.emulateMedia({ colorScheme });
    await openHistoryOf(page, 'ch03');
    await expectNoAxeViolations(page);
    expectNoConsoleErrors(errors);
  });
}

test('hypotheses of ch03 reflow at 320 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openHypotheses(page, 'ch03');
  await setTextScale(page, 2);
  await expectChapterReflow(page);
  expectNoConsoleErrors(errors);
});

test('How it went of ch01 reflows at 320 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openHistoryOf(page, 'ch01');
  await setTextScale(page, 2);
  await expectChapterReflow(page);
  expectNoConsoleErrors(errors);
});

test('reduced motion stops the stamp and the curve reveal', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHypotheses(page, 'ch01', ['wien']);
  const stamp = await computed(page, '.chapter-card[data-hypothesis="wien"] .chapter-stamp', ['animation-name']);
  expect(stamp['animation-name']).toBe('none');
  const clips = await page.locator('.chart-curves').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).clipPath),
  );
  expect(clips.length).toBeGreaterThan(0);
  for (const clip of clips) expect(clip).toBe('none');
  expectNoConsoleErrors(errors);
});
