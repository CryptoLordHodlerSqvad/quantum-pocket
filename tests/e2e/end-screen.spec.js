import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';
import {
  CHAPTER_IDS,
  chapterFile,
  openEnd,
  openHome,
  progressFor,
  seedProgress,
  snapshotFor,
  textsOf,
  TOTAL_PAGES,
} from './helpers/end-screen.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';

test('finishing the last unfinished chapter leads to the screen', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const snapshot = { stage: 'explore', hypothesis: 'bohr', prediction: 'two', tried: ['classical'], finished: false };
  await seedProgress(page, progressFor({ chapter: 'ch05', snapshot }));
  await openHome(page);
  const texts = await textsOf(page);

  await expect(page.locator('#journey-entry')).toBeHidden();
  await page.tap('#main-action');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect(page.locator('#chapter-action')).toHaveText(texts['action.journey']);

  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).screen).toBe('end');
  expect((await screen(page)).style).toBe('story');
  await expect(page.locator('#end-title')).toBeVisible();
  expect((await screen(page)).summary.rows).toHaveLength(CHAPTER_IDS.length);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);

  await page.tap('#end-back');
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await expect(page.locator('#journey-entry')).toBeVisible();
});

test('ten chapters finished do not show it', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const overrides = { ch05: { snapshot: { stage: 'bench', finished: false } } };
  await seedProgress(page, progressFor({ chapter: 'ch04', overrides }));
  await openHome(page);
  const texts = await textsOf(page);

  await expect(page.locator('#journey-entry')).toBeHidden();
  await page.tap('#chapter-entry-ch04');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect(page.locator('#chapter-action')).toHaveText(texts['action.forward']);
  expect(texts['action.forward']).not.toBe(texts['action.journey']);
  expectNoConsoleErrors(errors);
});

test('it reopens from the home after a reload, and opening writes nothing', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, progressFor());
  await openHome(page);
  const stored = await page.evaluate((key) => localStorage.getItem(key), PROGRESS_KEY);

  await openEnd(page);
  await page.tap('#end-back');
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
  await expect(page.locator('#journey-entry')).toBeVisible();
  await openEnd(page);
  expect(await page.evaluate((key) => localStorage.getItem(key), PROGRESS_KEY)).toBe(stored);
  expectNoConsoleErrors(errors);
});

test('the summary numbers match a seeded save', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const overrides = {
    ch01: {
      snapshot: { hypothesis: 'planck', prediction: 'line', tried: ['wien', 'rayleighJeans'] },
      notebook: { found: [`ch01/${chapterFile('ch01').anecdotes[0].id}`], seen: [] },
    },
    ch02: { snapshot: { hypothesis: 'einstein', prediction: 'later', tried: ['wave'] } },
    ch03: { snapshot: { hypothesis: 'rutherford', prediction: 'unknown', tried: [] } },
    ch04: { snapshot: { hypothesis: 'bohr', prediction: 1.5, tried: [] } },
  };
  await seedProgress(page, progressFor({ overrides }));
  await openHome(page);
  const texts = await textsOf(page);
  await openEnd(page);

  const { summary } = await screen(page);
  expect(summary.matched).toEqual({ count: 1, total: 2 });
  expect(summary.pages.count).toBe(1);
  expect(summary.pages.total).toBe(TOTAL_PAGES);
  expect(summary.rows[0]).toMatchObject({ discarded: 2, prediction: { kind: 'agrees' } });
  expect(summary.rows[1].prediction.kind).toBe('differs');
  expect(summary.rows[2].prediction.kind).toBe('unknown');
  expect(summary.rows[3].prediction).toEqual({ kind: 'number', value: 1.5 });

  const matched = texts['end.matched.one'].replace('{count}', '1').replace('{total}', '2');
  await expect(page.locator('#end-matched')).toHaveText(matched);
  await expect(page.locator('#end-chapters li')).toHaveCount(CHAPTER_IDS.length);
  expectNoConsoleErrors(errors);
});
