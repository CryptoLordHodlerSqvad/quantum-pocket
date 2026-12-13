import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';

const FINISHED = { stage: 'history', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [], finished: true };

const ui = (lang) => JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));

async function uiText(page, key, depth = 'explorer') {
  const value = ui(await page.evaluate(() => document.documentElement.lang))[key];
  return typeof value === 'string' ? value : value[depth];
}

async function seedProgress(page, chapter, snapshot) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter, snapshot })]);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function openHistory(page, id) {
  await page.tap(id === 'ch01' ? '#chapter-entry' : `#chapter-entry-${id}`);
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
}

test('history of chapter 10 opens chapter 11', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, 'ch10', FINISHED);
  await openHome(page);
  await openHistory(page, 'ch10');

  await expect(page.locator('#chapter-next')).toBeVisible();
  await expect(page.locator('#chapter-forward')).toBeEnabled();
  await expect(page.locator('#chapter-forward')).toHaveText(await uiText(page, 'action.forward'));
  await expect(page.getByText(await uiText(page, 'chapter.comingSoon'), { exact: true })).toHaveCount(0);
  await expect(page.locator('#chapter-end')).toHaveCount(0);
  await expectNoAxeViolations(page);

  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-forward')]);
  await page.waitForFunction(() => Boolean(window.__game));
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const state = await screen(page);
  expect(state.chapter).toBe('ch11');
  expect(state.stage).toBe('read');
  expectNoConsoleErrors(errors);
});

test('history of chapter 11 ends the game', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, 'ch11', FINISHED);
  await openHome(page);
  await openHistory(page, 'ch11');

  await expect(page.locator('#chapter-forward')).toHaveCount(0);
  await expect(page.getByText(await uiText(page, 'chapter.comingSoon'), { exact: true })).toHaveCount(0);
  await expect(page.locator('#chapter-end')).toHaveText(await uiText(page, 'chapter.end', 'explorer'));
  await expect(page.locator('#chapter-next')).toBeVisible();
  await expect(page.locator('#chapter-action')).toHaveText(await uiText(page, 'action.timeline'));
  await expectNoAxeViolations(page);

  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry-ch11')).toBeVisible();
  expectNoConsoleErrors(errors);
});

test('a coming next entry keeps Forward in time disabled', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.route('**/data/chapters/index.json', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ chapters: [{ id: 'ch01' }, { id: 'ch02', coming: true }] }),
    }),
  );
  await seedProgress(page, 'ch01', FINISHED);
  await openHome(page);
  await openHistory(page, 'ch01');

  await expect(page.locator('#chapter-forward')).toBeDisabled();
  await expect(page.locator('#chapter-forward')).toHaveText(await uiText(page, 'action.forward'));
  await expect(page.locator('#chapter-forward + p')).toHaveText(await uiText(page, 'chapter.comingSoon'));
  await expect(page.locator('#chapter-end')).toHaveCount(0);
  await expect(page.locator('#chapter-action')).toHaveText(await uiText(page, 'action.replay'));
  expectNoConsoleErrors(errors);
});
