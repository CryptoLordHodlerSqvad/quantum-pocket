import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, expectNoHorizontalScroll, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { openChapter4 } from './helpers/ch04.js';
import { screen, expectStage } from './helpers/game.js';
import { waitForGame } from './helpers/journey.js';
import { shown } from './helpers/terms.js';
import { formulaPieces } from '../../src/chapters/formula-depth.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CASES = [
  { chapter: 'ch01', id: 'planck' },
  { chapter: 'ch04', id: 'bohr' },
];

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

function hypothesisOf(chapter, id) {
  return readJson(`../../data/chapters/${chapter}.json`).hypotheses.find((h) => h.id === id);
}

async function translate(page, chapter, key, depth = 'explorer', params = {}) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = readJson(`../../i18n/${chapter}.${lang}.json`);
  const text = await page.evaluate(
    async ({ lang, dictionary, key, depth, params }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      return createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang })(key, { depth, params });
    },
    { lang, dictionary, key, depth, params },
  );
  return shown(text);
}

async function openHypotheses(page, chapter, depth) {
  if (chapter === 'ch01') {
    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.tap('#chapter-entry');
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  } else {
    await openChapter4(page);
  }
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

function cardOf(page, id) {
  return page.locator(`.chapter-card[data-hypothesis="${id}"]`);
}

async function expectFormulaSpoken(page, chapter, card, id) {
  const formula = hypothesisOf(chapter, id).formula;
  const data = readJson(`../../data/chapters/${chapter}.json`);
  const entry = data.formulas.find((item) => item.id === formula);
  await expect(card.locator('.formula > [aria-hidden="true"]')).toHaveText(
    formulaPieces(entry.text).map((piece) => piece.text).join(''),
  );
  await expect(card.locator('.formula > .visually-hidden')).toHaveText(
    await translate(page, chapter, `${chapter}.formula.${formula}`),
  );
}

async function expectAxeAndTargets(page, errors) {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await expectTargetsAtLeast(page, 44);
  expectNoConsoleErrors(errors);
}

for (const { chapter, id } of CASES) {
  const { key, params = {} } = hypothesisOf(chapter, id);

  test(`${chapter} ${id} at explorer: body only, no formula and no tell-me-more`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openHypotheses(page, chapter, 'explorer');
    const card = cardOf(page, id);

    await expect(card.locator('h3 + p')).toHaveText(await translate(page, chapter, key, 'explorer', params));
    await expect(card.locator('.formula')).toHaveCount(0);
    await expect(card.locator('.more')).toHaveCount(0);
    await expect(card).not.toContainText('=');
    await expectAxeAndTargets(page, errors);
  });

  test(`${chapter} ${id} at enthusiast: tell me more shows the researcher text and the formula`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openHypotheses(page, chapter, 'enthusiast');
    const card = cardOf(page, id);

    await expect(card.locator('h3 + p')).toHaveText(await translate(page, chapter, key, 'enthusiast', params));
    await expect(card.locator('.formula')).toHaveCount(0);
    await card.locator('.more').tap();
    await expect(card.locator('.more-detail')).toHaveText(await translate(page, chapter, key, 'researcher', params));
    await expect(card.locator('.more-detail + .formula')).toHaveCount(1);
    await expectFormulaSpoken(page, chapter, card, id);
    await expectAxeAndTargets(page, errors);
  });

  test(`${chapter} ${id} at researcher: the formula follows the body without a tap`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openHypotheses(page, chapter, 'researcher');
    const card = cardOf(page, id);

    await expect(card.locator('h3 + p')).toHaveText(await translate(page, chapter, key, 'researcher', params));
    await expect(card.locator('h3 + p + .formula')).toHaveCount(1);
    await expect(card.locator('.more')).toHaveCount(0);
    await expectFormulaSpoken(page, chapter, card, id);
    await expectAxeAndTargets(page, errors);
  });
}

test('the planck formula fits its card at 320 px and 200% text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openHypotheses(page, 'ch01', 'researcher');
  await setTextScale(page, 2);

  const card = cardOf(page, 'planck');
  const formula = card.locator('.formula');
  const cardBox = await card.boundingBox();
  const formulaBox = await formula.boundingBox();
  expect(formulaBox.x + formulaBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 1);
  expect(await formula.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await expectNoHorizontalScroll(page);
  expectNoConsoleErrors(errors);
});
