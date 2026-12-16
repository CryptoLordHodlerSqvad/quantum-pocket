import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { screen } from './game.js';

const PROGRESS_KEY = 'quantum-pocket.progress';

export const CHAPTER_IDS = ['ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06', 'ch07', 'ch08', 'ch09', 'ch10', 'ch11'];

export const HELD = {
  ch01: 'planck',
  ch02: 'einstein',
  ch03: 'rutherford',
  ch04: 'bohr',
  ch05: 'bohr',
  ch06: 'compton',
  ch07: 'debroglie',
  ch08: 'dots',
  ch09: 'proton',
  ch10: 'quantum',
  ch11: 'woottersZurek',
};

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

export const chapterFile = (id) => readJson(`../../../data/chapters/${id}.json`);

export const TOTAL_PAGES = CHAPTER_IDS.reduce((sum, id) => sum + chapterFile(id).anecdotes.length, 0);

export async function textsOf(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return readJson(`../../../i18n/ui.${lang}.json`);
}

export function snapshotFor(id, extra = {}) {
  return {
    stage: 'explore',
    hypothesis: HELD[id],
    prediction: null,
    tried: [],
    temperature: null,
    challenges: [],
    finished: true,
    ...extra,
  };
}

function entryFor(id, { snapshot = {}, notebook } = {}) {
  return { snapshot: snapshotFor(id, snapshot), ...(notebook ? { notebook } : {}) };
}

export function progressFor({ chapter = 'ch11', snapshot = snapshotFor(chapter), overrides = {} } = {}) {
  const others = {};
  for (const id of CHAPTER_IDS) {
    if (id !== chapter) others[id] = entryFor(id, overrides[id]);
  }
  return { version: 1, chapter, snapshot, others };
}

export async function seedProgress(page, progress) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify(progress)]);
}

export async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

export async function openEnd(page) {
  await page.tap('#journey-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('end');
}
