import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { PROGRESS_KEY } from '../../src/state/progress.js';
import { expectStage } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

const DONE = { stage: 'history', hypothesis: 'planck', prediction: null, tried: ['planck'], temperature: 1500, challenges: [] };

async function seedProgress(page, snapshot) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter: 'ch01', snapshot })]);
}

async function openHome(page) {
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function gameState(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function replayToRead(page) {
  await page.tap('#chapter-entry');
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await page.tap('#chapter-replay');
  await expectStage(page, 'read');
}

test('the phone Back after play again returns to the home', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  await replayToRead(page);

  await page.goBack();
  await expect.poll(async () => (await gameState(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'again');
  expectNoConsoleErrors(errors);
});

test('Back walks the replayed stages, then the home', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  await replayToRead(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.goBack();
  await expectStage(page, 'read');
  await expect.poll(async () => (await gameState(page)).screen).toBe('chapter');

  await page.goBack();
  await expect.poll(async () => (await gameState(page)).screen).toBe('shell');
  expectNoConsoleErrors(errors);
});

test('the in-app Back after play again still goes home', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, DONE);
  await openHome(page);
  await replayToRead(page);

  await page.tap('#chapter-back');
  await expect.poll(async () => (await gameState(page)).screen).toBe('shell');
  await expect(page.locator('#chapter-entry')).toHaveAttribute('data-status', 'again');
  expectNoConsoleErrors(errors);
});
