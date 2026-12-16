import { expect } from '@playwright/test';
import { expectStage, screen } from './game.js';
import { assembleRightBench } from './matrix.js';
import { settledFrame } from './page-checks.js';
import { chooseBenchView } from './schematic.js';

export const MAX_CALLS = 24;
export const MAX_TRIANGLES = 50000;

export async function memoryCounts(page) {
  const { geometries, textures, programs } = (await screen(page)).render;
  return { geometries, textures, programs };
}

export async function expectSceneBudget(page) {
  await settledFrame(page);
  const { calls, triangles } = (await screen(page)).render;
  expect(calls).toBeLessThanOrEqual(MAX_CALLS);
  expect(triangles).toBeLessThanOrEqual(MAX_TRIANGLES);
}

export async function expectBenchBudget(page, chapter) {
  await page.tap(`.chapter-card[data-hypothesis="${chapter.hypotheses[0].id}"] button:not(.term)`);
  await expectStage(page, 'bench');
  await chooseBenchView(page, '3d');
  await assembleRightBench(page, chapter);
  await expectSceneBudget(page);
  await page.goBack();
  await expectStage(page, 'hypotheses');
}

export async function expectReopenAtBaseline(page, baseline, cycles = 3) {
  await settledFrame(page);
  const open = await memoryCounts(page);
  const { stage } = await screen(page);
  for (let cycle = 0; cycle < cycles; cycle++) {
    await page.tap('#chapter-back');
    await expect.poll(async () => (await screen(page)).screen).toBe('shell');
    await expect.poll(() => memoryCounts(page)).toEqual(baseline);
    await page.tap('#main-action');
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
    await expectStage(page, stage);
    await settledFrame(page);
    await expect.poll(() => memoryCounts(page)).toEqual(open);
  }
}
