import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function frames(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
}

async function reachHypotheses(page) {
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await frames(page);
}

async function reachBench(page) {
  await openChapter(page);
  await reachHypotheses(page);
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await frames(page);
}

async function readLocaleFile(page, prefix) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return JSON.parse(readFileSync(new URL(`../../i18n/${prefix}.${lang}.json`, import.meta.url), 'utf8'));
}

async function idleHintCount(page) {
  return page.locator('.bench-slot.idle-hint').count();
}

test('bench pulses after 21 s of idle, stops on a tap, and only lights the free place', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await advance(page, 19000);
  expect((await screen(page)).idle).toBe(false);
  expect(await idleHintCount(page)).toBe(0);

  await advance(page, 2000);
  expect((await screen(page)).idle).toBe(true);
  expect((await screen(page)).bench.idle).toBe(true);
  expect(await idleHintCount(page)).toBe(2);
  const animation = await page.locator('[data-slot="source"]').evaluate((node) => getComputedStyle(node).animationName);
  expect(animation).toBe('bench-pulse');

  await page.tap('[data-instrument="cavity"]');
  expect((await screen(page)).idle).toBe(false);
  expect(await idleHintCount(page)).toBe(0);

  await frames(page);
  await advance(page, 21000);
  expect(await idleHintCount(page)).toBe(1);
  await expect(page.locator('.bench-slot.idle-hint')).toHaveAttribute('data-slot', 'source');
  expectNoConsoleErrors(errors);
});

test('reduced motion: the idle cue is a solid outline, not an animation', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=7');
  await reachBench(page);

  await advance(page, 19000);
  await advance(page, 2000);
  expect((await screen(page)).idle).toBe(true);
  const style = await page.locator('[data-slot="source"]').evaluate((node) => {
    const computed = getComputedStyle(node);
    return { animation: computed.animationName, top: computed.borderTopStyle, width: computed.borderTopWidth };
  });
  expect(style).toEqual({ animation: 'none', top: 'solid', width: '3px' });
  expectNoConsoleErrors(errors);
});

test('a ready bench does not pulse', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="cavity"]');
  await page.tap('[data-slot="source"]');
  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="detector"]');
  expect((await screen(page)).bench.ready).toBe(true);
  await frames(page);

  await advance(page, 21000);
  expect(await idleHintCount(page)).toBe(0);
  expectNoConsoleErrors(errors);
});

test('hypotheses: the idle line offers a ladder hint and keeps focus and scroll', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await reachHypotheses(page);

  const ui = await readLocaleFile(page, 'ui');
  const ladder = await readLocaleFile(page, 'ch01');
  const hints = Object.values(ladder['ch01.ladder.point']);

  await advance(page, 19000);
  await expect(page.locator('#chapter-aid-line')).toHaveText(ui['chapter.choose']);
  const focusBefore = await page.evaluate(() => document.activeElement.id);
  const scrollBefore = await page.locator('#chapter').evaluate((node) => node.scrollTop);

  await advance(page, 2000);
  expect((await screen(page)).idle).toBe(true);
  const line = page.locator('#chapter-aid-line');
  const text = await line.textContent();
  expect(hints).toContain(text);
  expect(text).not.toBe(ui['chapter.choose']);
  await expect(line).toHaveAttribute('role', 'status');
  expect((await screen(page)).aid).toEqual({ level: 0, asked: false, shown: false });
  expect(await page.evaluate(() => document.activeElement.id)).toBe(focusBefore);
  expect(await page.locator('#chapter').evaluate((node) => node.scrollTop)).toBe(scrollBefore);

  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  expect((await screen(page)).idle).toBe(false);
  expectNoConsoleErrors(errors);
});

test('idle does not run on the read screen, and the notebook pauses it on the bench', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await reachHypotheses(page);
  await page.goBack();
  await expectStage(page, 'read');

  await advance(page, 30000);
  expect((await screen(page)).idle).toBe(false);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
  await frames(page);

  await page.tap('#notebook-open');
  await advance(page, 21000);
  expect((await screen(page)).idle).toBe(false);
  expect(await idleHintCount(page)).toBe(0);
  expectNoConsoleErrors(errors);
});
