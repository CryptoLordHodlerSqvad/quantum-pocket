import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectStage } from './helpers/game.js';
import { openChapter8, reachPrediction } from './helpers/ch08.js';
import { predictFor, runNature } from './helpers/matrix.js';

test.setTimeout(120000);

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

async function openHypotheses(page) {
  await openChapter8(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

test('charge hypothesis: curve is shape only and dots are whole electrons', async ({ page }) => {
  const chapter = readJson('../../data/chapters/ch08.json');
  await openHypotheses(page);
  await reachPrediction(page, 'charge');
  await predictFor(page, chapter, 'explorer', 'charge');
  await expectStage(page, 'nature');
  await runNature(page);

  const lang = await page.evaluate(() => document.documentElement.lang);
  const ch08 = readJson(`../../i18n/ch08.${lang}.json`);
  await expect(page.locator('.legend-hypothesis')).toHaveText(
    ch08['ch08.curveShape'].replace('{name}', 'Erwin Schrödinger'),
  );
  await expect(page.locator('.legend-points')).toHaveText(ch08['ch08.pointsLegend']);
  const width = await page.locator('.legend-points').evaluate((el) => getComputedStyle(el, '::before').width);
  expect(parseFloat(width)).toBeGreaterThan(0);
});

test('dots hypothesis: curve names Born and no point legend', async ({ page }) => {
  const chapter = readJson('../../data/chapters/ch08.json');
  const born = chapter.hypotheses.find((h) => h.id === 'dots');
  await openHypotheses(page);
  await reachPrediction(page, 'dots');
  await predictFor(page, chapter, 'explorer', 'dots');
  await expectStage(page, 'nature');
  await runNature(page);

  const lang = await page.evaluate(() => document.documentElement.lang);
  const ui = readJson(`../../i18n/ui.${lang}.json`);
  await expect(page.locator('.legend-hypothesis')).toHaveText(
    ui['chapter.curve'].replace('{name}', born.person),
  );
  await expect(page.locator('.legend-points')).toHaveCount(0);
});
