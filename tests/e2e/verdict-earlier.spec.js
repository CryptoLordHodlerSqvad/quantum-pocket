import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { assembleRightBench, openChapter, predictFor, runNature } from './helpers/matrix.js';
import { outcomeTextInPage } from './helpers/outcome.js';

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

const ch01 = readJson('../../../data/chapters/ch01.json');
const ch10 = readJson('../../../data/chapters/ch10.json');

async function uiStrings(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return readJson(`../../../i18n/ui.${lang}.json`);
}

test('a choice prediction carried over from a refuted test does not read as the first test choice', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);

  await openChapter(page, ch01);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleRightBench(page, ch01);
  await page.tap('#chapter-action');
  await predictFor(page, ch01, 'explorer', 'wien');
  await expectStage(page, 'nature');
  await runNature(page);

  const first = await screen(page);
  expect(first.verdict.holds).toBe(false);
  expect(first.verdict.outcome).not.toHaveProperty('earlier');

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await page.tap('#chapter-action');
  await expectStage(page, 'nature');
  await runNature(page);

  const { verdict } = await screen(page);
  expect(verdict.holds).toBe(true);
  expect(verdict.outcome).toEqual({ kind: 'choice', hypothesis: 'wien', agrees: false, earlier: true });
  await expect(page.locator('#chapter-outcome')).toHaveText(
    await outcomeTextInPage(page, ch01, 'explorer', verdict.outcome),
  );
  const ui = await uiStrings(page);
  const text = await page.locator('#chapter-outcome').textContent();
  expect(text).not.toContain(ui['chapter.outcome.differs'].split('{choice}')[1]);
  expectNoConsoleErrors(errors);
});

test('a number prediction carried over from a refuted test starts with the earlier sentence', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);

  await openChapter(page, ch10);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="local"] button:not(.term)');
  await expectStage(page, 'bench');
  await assembleRightBench(page, ch10);
  await page.tap('#chapter-action');
  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await runNature(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="quantum"] button:not(.term)');
  await expectStage(page, 'bench');
  await page.tap('#chapter-action');
  await expectStage(page, 'nature');
  await runNature(page);

  const { verdict } = await screen(page);
  expect(verdict.holds).toBe(true);
  expect(verdict.outcome.kind).toBe('number');
  expect(verdict.outcome.earlier).toBe(true);
  await expect(page.locator('#chapter-outcome')).toHaveText(
    await outcomeTextInPage(page, ch10, 'researcher', verdict.outcome),
  );
  const ui = await uiStrings(page);
  const text = await page.locator('#chapter-outcome').textContent();
  expect(text.startsWith(ui['chapter.outcome.earlier'])).toBe(true);
  expectNoConsoleErrors(errors);
});
