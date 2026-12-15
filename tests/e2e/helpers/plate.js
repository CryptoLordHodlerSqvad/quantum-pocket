import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { screen, expectStage } from './game.js';
import { advance } from './explore.js';

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';
const SETTINGS = { version: 1, depth: 'explorer', sound: false, lang: 'en', motion: null };
export const MARK_SELECTOR = 'circle, path, line, rect, polyline, polygon, ellipse';
export const PLATE_BLACK = 'rgb(11, 12, 14)';
export const CHAPTERS = JSON.parse(readFileSync(new URL('../../../data/chapters/index.json', import.meta.url), 'utf8')).chapters.map(
  ({ id }) => id,
);

export function readChapter(id) {
  return JSON.parse(readFileSync(new URL(`../../../data/chapters/${id}.json`, import.meta.url), 'utf8'));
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

export async function seedSnapshot(page, id, stage, index = -1) {
  const chapter = readChapter(id);
  const hypothesis = chapter.hypotheses.at(index).id;
  const snapshot = {
    stage, hypothesis, prediction: null, tried: [], temperature: null, challenges: [], bench: benchOf(chapter),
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

async function seedNature(page, id, index = -1) {
  return seedSnapshot(page, id, 'predict', index);
}

export async function openExplore(page, id) {
  await seedSnapshot(page, id, 'explore');
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  await advance(page, 0);
  if ((await screen(page)).screen !== 'chapter') await page.tap('#main-action');
  await expectStage(page, 'explore');
  expect((await screen(page)).chapter).toBe(id);
  await advance(page, 1000);
}

export async function openNature(page, id, index = -1) {
  const choice = await seedNature(page, id, index);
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

export async function advanceToVerdict(page) {
  for (let step = 0; step < 600 && (await screen(page)).stage === 'nature'; step++) {
    await advance(page, 200);
  }
  await expectStage(page, 'verdict');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'plate');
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

export async function expectDataUntouchedByPlate(page) {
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
