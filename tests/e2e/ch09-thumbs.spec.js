import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage } from './helpers/game.js';
import { expectNoHorizontalScroll, expectTargetsAtLeast, setTextScale } from './helpers/page-checks.js';
import { openChapter9, reachPrediction } from './helpers/ch09.js';

const IDS = ['electron', 'positive', 'proton'];

function readDictionary(lang) {
  return JSON.parse(readFileSync(new URL(`../../i18n/ch09.${lang}.json`, import.meta.url), 'utf8'));
}

function choiceThumb(page, id) {
  return page.locator(`.chapter-choice[data-choice="${id}"] .chart-thumb`);
}

async function strokeWidth(page, id) {
  return page.locator(`.chapter-choice[data-choice="${id}"] polyline`).first().evaluate(
    (node) => parseFloat(getComputedStyle(node).strokeWidth),
  );
}

test.describe('chapter 9 hypothesis drawings', () => {
  test.setTimeout(120000);

  test('each drawing is a labelled image with plate and arrow, and the proton is heavy', async ({ page }) => {
    await openChapter9(page);
    await page.tap('[data-depth="explorer"]');
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await reachPrediction(page, 'electron');
    const lang = await page.evaluate(() => document.documentElement.lang);
    const dictionary = readDictionary(lang);
    for (const id of IDS) {
      const thumb = choiceThumb(page, id);
      await expect(thumb).toHaveAttribute('role', 'img');
      await expect(thumb).toHaveAttribute('aria-label', dictionary[`ch09.thumbAlt.${id}`]);
      await expect(thumb.locator('.thumb-plate')).toHaveCount(1);
      await expect(thumb.locator('.thumb-arrow')).toHaveCount(1);
    }
    expect(await strokeWidth(page, 'proton')).toBeGreaterThanOrEqual(2 * (await strokeWidth(page, 'electron')));
    const heights = await page.locator('.chapter-choice .chart-thumb').evaluateAll(
      (nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().height)),
    );
    expect(new Set(heights).size).toBe(1);
    await expectNoAxeViolations(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expectNoAxeViolations(page);
  });

  test('the prediction screen fits a 320 wide phone at double text', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openChapter9(page);
    await setTextScale(page, 2);
    await page.tap('[data-depth="explorer"]');
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await reachPrediction(page, 'electron');
    await expectNoHorizontalScroll(page);
    await expectTargetsAtLeast(page, 44);
  });
});
