import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { expectStage, reachBench, screen, waitForGame } from './game.js';
import { tapSchematicSlot } from './schematic.js';

export const CHAPTER_IDS = ['ch01', 'ch02', 'ch03', 'ch04', 'ch06', 'ch07', 'ch08', 'ch09', 'ch10', 'ch11'];

function loadChapter(id) {
  return JSON.parse(readFileSync(new URL(`../../../data/chapters/${id}.json`, import.meta.url), 'utf8'));
}

function rightBench(chapter) {
  return Object.keys(chapter.schematic.slots).flatMap((slot) => {
    const instrument = chapter.instruments.find((item) => item.right && item.slot === slot);
    if (!instrument) return [];
    const { parts } = chapter.schematic.instruments[instrument.id];
    return [{ slot, id: instrument.id, parts: parts.map((part) => part.key) }];
  });
}

export const RIGHT_BENCH = Object.fromEntries(
  CHAPTER_IDS.map((id) => [id, rightBench(loadChapter(id))]),
);

export async function openChapterBench(page, id) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  if (id === 'ch01') {
    await reachBench(page);
    return;
  }
  await Promise.all([page.waitForEvent('load'), page.tap(`#chapter-entry-${id}`)]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  if ((await page.locator('[data-depth="explorer"]').count()) > 0) {
    await page.tap('[data-depth="explorer"]');
  }
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.locator('.chapter-card button:not(.term)').first().tap();
  await expectStage(page, 'bench');
}

export async function assembleReady(page, id, pickedFirst = false) {
  for (const [index, { slot, id: instrument }] of RIGHT_BENCH[id].entries()) {
    if (index > 0 || !pickedFirst) await page.tap(`[data-instrument="${instrument}"]`);
    await tapSchematicSlot(page, slot);
  }
  const state = await screen(page);
  const parts = RIGHT_BENCH[id].flatMap((item) => item.parts);
  expect(state.bench.ready).toBe(true);
  expect(state.bench.view).toBe('schematic');
  expect(state.bench.schematic.parts).toEqual(parts);
  await expect(page.locator('.schematic-legend li')).toHaveCount(parts.length);
}
