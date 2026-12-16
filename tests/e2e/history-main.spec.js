import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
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

async function openHistory(page, id) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  await page.tap(id === 'ch01' ? '#chapter-entry' : `#chapter-entry-${id}`);
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
}

test('history main action moves forward to the next chapter', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, 'ch01', FINISHED);
  await openHistory(page, 'ch01');

  const action = page.locator('#chapter-action');
  await expect(action).toHaveText(await uiText(page, 'action.forward'));
  await expect(action).toBeEnabled();
  const box = await action.boundingBox();
  expect(box.y + box.height).toBeGreaterThan((640 * 2) / 3);
  await expect(page.locator('#chapter-replay')).toHaveText(await uiText(page, 'action.replay'));
  await expectNoAxeViolations(page);

  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-action')]);
  await page.waitForFunction(() => Boolean(window.__game));
  await expect.poll(async () => (await screen(page)).chapter).toBe('ch02');
  await expectStage(page, 'read');
  expectNoConsoleErrors(errors);
});

test('history replay restarts the chapter and Back returns home', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, 'ch01', FINISHED);
  await openHistory(page, 'ch01');

  await page.tap('#chapter-replay');
  await expectStage(page, 'read');
  expect((await screen(page)).tried).toEqual([]);

  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  expectNoConsoleErrors(errors);
});

test('history of chapter 11 shows replay and leads to the timeline', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, 'ch11', FINISHED);
  await openHistory(page, 'ch11');

  await expect(page.locator('#chapter-replay')).toBeVisible();
  await expect(page.locator('#chapter-action')).toHaveText(await uiText(page, 'action.timeline'));
  expectNoConsoleErrors(errors);
});
