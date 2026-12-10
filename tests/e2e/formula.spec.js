import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

function chapterData() {
  const url = new URL('../../data/chapters/ch01.json', import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
}

test('the planck card shows its formula from the chapter data', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('[data-depth="researcher"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);

  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).stage).toBe('hypotheses');
  const planck = chapterData().formulas.find((formula) => formula.id === 'planck');
  await expect(page.locator('[data-hypothesis="planck"] p').first()).toContainText(planck.text);
  expectNoConsoleErrors(errors);
});
