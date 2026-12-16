import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { DEPTHS } from '../../../src/i18n/t.js';
import { advance } from './explore.js';
import { expectAsked, expectStage, screen } from './game.js';
import { waitForGame } from './journey.js';

const MAX_NATURE_STEPS = 120;
const NATURE_STEP_MS = 500;

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

export function matrixChapters() {
  return readJson('../../../data/chapters/index.json')
    .chapters.filter((entry) => !entry.coming)
    .map((entry) => readJson(`../../../data/chapters/${entry.id}.json`));
}

export function matrixCases(chapters, full) {
  if (full) return chapters.flatMap((chapter) => DEPTHS.map((depth) => ({ chapter, depth })));
  return chapters.map((chapter, i) => ({ chapter, depth: DEPTHS[i % DEPTHS.length] }));
}

export async function openChapter(page, chapter) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  const [first] = matrixChapters();
  if (chapter.id === first.id) {
    await page.tap('#chapter-entry');
  } else {
    await Promise.all([page.waitForEvent('load'), page.tap(`#chapter-entry-${chapter.id}`)]);
  }
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  const state = await screen(page);
  if ('chapter' in state) expect(state.chapter).toBe(chapter.id);
}

export async function assembleRightBench(page, chapter) {
  if (!(await screen(page)).bench.ready) {
    for (const instrument of chapter.instruments.filter((item) => item.right)) {
      await page.tap(`[data-instrument="${instrument.id}"]`);
      await page.tap(`[data-slot="${instrument.slot}"]`);
    }
  }
  expect((await screen(page)).bench.ready).toBe(true);
}

export async function predictFor(page, chapter, depth, hypothesisId) {
  if ((await screen(page)).stage === 'nature') return;
  if (depth !== 'explorer') {
    await page.tap('#predict-lock');
    return;
  }
  const { choices } = chapter.prediction;
  const choice =
    choices.find((item) => item.hypothesis === hypothesisId) ?? choices.find((item) => item.hypothesis === null);
  await page.tap(`[data-choice="${choice.id}"]`);
}

export async function runNature(page) {
  for (let step = 0; step < MAX_NATURE_STEPS && (await screen(page)).stage === 'nature'; step++) {
    await advance(page, NATURE_STEP_MS);
  }
  await expectStage(page, 'verdict');
}

export async function playHypothesisRight(page, chapter, depth, id) {
  await page.tap(`.chapter-card[data-hypothesis="${id}"] button:not(.term)`);
  await expectStage(page, 'bench');
  await assembleRightBench(page, chapter);
  await page.tap('#chapter-action');
  await expectAsked(page);
  await predictFor(page, chapter, depth, id);
  await expectStage(page, 'nature');
  await runNature(page);
  return (await screen(page)).verdict.holds;
}
