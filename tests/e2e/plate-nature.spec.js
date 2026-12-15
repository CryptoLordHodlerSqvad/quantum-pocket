import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { screen, expectStage } from './helpers/game.js';
import { advance } from './helpers/explore.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';
const SETTINGS = { version: 1, depth: 'explorer', sound: false, lang: 'en', motion: null };
const MARK_SELECTOR = 'circle, path, line, rect, polyline, polygon, ellipse';
const PLATE_BLACK = 'rgb(11, 12, 14)';
const GHOST_STROKE = 'rgb(185, 179, 166)';
const AXE_CHAPTERS = ['ch01', 'ch04', 'ch08', 'ch11'];
const CHAPTERS = JSON.parse(readFileSync(new URL('../../data/chapters/index.json', import.meta.url), 'utf8')).chapters.map(
  ({ id }) => id,
);

function readChapter(id) {
  return JSON.parse(readFileSync(new URL(`../../data/chapters/${id}.json`, import.meta.url), 'utf8'));
}

function benchOf(chapter) {
  const bench = {};
  for (const { id, slot } of chapter.instruments) {
    if (!bench[slot]) bench[slot] = id;
  }
  return bench;
}

function choiceOf(chapter, hypothesis) {
  const choices = chapter.prediction.choices;
  return choices.find((entry) => entry.hypothesis === hypothesis) ?? choices[0];
}

async function seedNature(page, id) {
  const chapter = readChapter(id);
  const hypothesis = chapter.hypotheses.at(-1).id;
  const snapshot = {
    stage: 'predict', hypothesis, prediction: null, tried: [], temperature: null, challenges: [], bench: benchOf(chapter),
  };
  await page.addInitScript(([progressKey, progress, settingsKey, settings]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(progressKey, progress);
      localStorage.setItem(settingsKey, settings);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter: id, snapshot }), SETTINGS_KEY, JSON.stringify(SETTINGS)]);
  return choiceOf(chapter, hypothesis).id;
}

async function openNature(page, id) {
  const choice = await seedNature(page, id);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  await advance(page, 0);
  if ((await screen(page)).screen !== 'chapter') await page.tap('#main-action');
  await expectStage(page, 'predict');
  expect((await screen(page)).chapter).toBe(id);
  const chosen = `[data-choice="${choice}"]`;
  await page.tap((await page.locator(chosen).count()) > 0 ? chosen : '#predict-lock');
  await expectStage(page, 'nature');
  await advance(page, 1000);
}

function collectMarks(selector) {
  const round = (value) => Math.round(value * 100) / 100;
  const svgs = [...document.querySelectorAll('#chapter-stage svg')];
  const marks = svgs.flatMap((svg) =>
    [...svg.querySelectorAll(selector)].map((mark) => {
      const b = mark.getBBox();
      return [mark.outerHTML, round(b.x), round(b.y), round(b.width), round(b.height)];
    }),
  );
  return { marks, viewBoxes: svgs.map((svg) => svg.getAttribute('viewBox')) };
}

function collectFilters(selector) {
  return [...document.querySelectorAll(selector)].map((mark) => ({
    computed: getComputedStyle(mark).filter,
    attribute: mark.getAttribute('filter'),
  }));
}

async function expectPlate(page) {
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'plate');
  const background = await page.locator('#chapter').evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).toBe(PLATE_BLACK);
  const count = page.locator('#chapter-count');
  await expect(count).toBeVisible();
  const family = await count.evaluate((element) => getComputedStyle(element).fontFamily);
  expect(family).toContain('QP Mono');
  const figures = await count.evaluate((element) => getComputedStyle(element).fontVariantNumeric);
  expect(figures).toContain('tabular-nums');
}

async function expectDataUntouchedByPlate(page) {
  const filters = await page.evaluate(collectFilters, `#chapter-stage svg, #chapter-stage svg :is(g, ${MARK_SELECTOR})`);
  for (const { computed, attribute } of filters) {
    expect(computed).toBe('none');
    expect(attribute).toBeNull();
  }
  expect(await page.evaluate(() => document.querySelectorAll('feGaussianBlur, feDropShadow').length)).toBe(0);
  const withPlate = await page.evaluate(collectMarks, MARK_SELECTOR);
  await page.evaluate(() => document.querySelector('#chapter').removeAttribute('data-style'));
  const withoutPlate = await page.evaluate(collectMarks, MARK_SELECTOR);
  await page.evaluate(() => document.querySelector('#chapter').setAttribute('data-style', 'plate'));
  expect(withoutPlate).toEqual(withPlate);
}

async function advanceToVerdict(page) {
  for (let step = 0; step < 600 && (await screen(page)).stage === 'nature'; step++) {
    await advance(page, 200);
  }
  await expectStage(page, 'verdict');
  await expect(page.locator('#chapter')).not.toHaveAttribute('data-style');
}

for (const id of CHAPTERS) {
  test(`Nature answers of ${id} wears the Plate`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    await openNature(page, id);
    await expectPlate(page);
    await expectDataUntouchedByPlate(page);
    await advanceToVerdict(page);
    expectNoConsoleErrors(errors);
  });
}

test('the plate is black in the dark theme too', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await openNature(page, 'ch01');
  const background = await page.locator('#chapter').evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).toBe(PLATE_BLACK);
  expectNoConsoleErrors(errors);
});

test('the prediction ghost stays readable on black', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNature(page, 'ch01');
  const strokes = await page.locator('.curve-ghost').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).stroke),
  );
  expect(strokes.length).toBeGreaterThan(0);
  for (const stroke of strokes) expect(stroke).toBe(GHOST_STROKE);
  expectNoConsoleErrors(errors);
});

for (const colorScheme of ['light', 'dark']) {
  for (const id of AXE_CHAPTERS) {
    test(`axe is clean on ${id} Nature answers in ${colorScheme}`, async ({ page }) => {
      const errors = trackConsoleErrors(page);
      await page.emulateMedia({ colorScheme });
      await openNature(page, id);
      await expectNoAxeViolations(page);
      expectNoConsoleErrors(errors);
    });
  }
}

for (const id of ['ch03', 'ch08']) {
  test(`Nature answers of ${id} reflow at 320 px with 200 % text`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await openNature(page, id);
    await setTextScale(page, 2);
    const chapter = await page.locator('#chapter').evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(chapter.scrollWidth).toBeLessThanOrEqual(chapter.clientWidth);
    const box = await page.locator('#chapter-count').boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await expectTargetsAtLeast(page, 44);
    expectNoConsoleErrors(errors);
  });
}

test('reduced motion stops the count digits on Nature answers', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openNature(page, 'ch01');
  const names = await page.locator('#chapter-count .count-digit').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).animationName),
  );
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) expect(name).toBe('none');
  expectNoConsoleErrors(errors);
});
