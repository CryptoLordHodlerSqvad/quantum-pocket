import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';
import { formulaPieces } from '../../src/chapters/formula-depth.js';

function chapterData() {
  const url = new URL('../../data/chapters/ch01.json', import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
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
  await expect(page.locator('[data-hypothesis="planck"] .formula > [aria-hidden="true"]')).toHaveText(formulaPieces(planck.text).map((piece) => piece.text).join(''));
  expectNoConsoleErrors(errors);
});
