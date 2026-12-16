import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, expectNoHorizontalScroll, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { openHome, seedProgress } from './helpers/end-screen.js';
import { screen } from './helpers/game.js';
import { shown } from './helpers/terms.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CASES = [
  { chapter: 'ch01', hypothesis: 'planck' },
  { chapter: 'ch04', hypothesis: 'bohr' },
  { chapter: 'ch11', hypothesis: 'woottersZurek' },
];

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const chapterData = (id) => readJson(`../../data/chapters/${id}.json`);
const entryId = (id) => (id === 'ch01' ? '#chapter-entry' : `#chapter-entry-${id}`);

function langOf(testInfo) {
  return testInfo.project.name.endsWith('-it') ? 'it' : 'en';
}

function fill(template, values) {
  return Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, String(value)), template);
}

async function openCard(page, { chapter, hypothesis }, depth, snapshot) {
  const save = { chapter, snapshot: { hypothesis, tried: [], temperature: null, challenges: [], ...snapshot }, notebook: { found: [], seen: [] } };
  await seedProgress(page, { version: 1, ...save });
  await openHome(page);
  await page.tap(entryId(chapter));
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  if ((await page.locator('[data-depth]').count()) === 0) await page.tap('#depth-label');
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('#depth-panel')).toBeHidden();
  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
}

const FINISHED = { stage: 'history' };

async function expectAxeAndTargets(page, errors) {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await expectTargetsAtLeast(page, 44);
  expectNoConsoleErrors(errors);
}

for (const entry of CASES) {
  const { chapter, hypothesis } = entry;
  const data = chapterData(chapter);
  const symbols = data.card.symbols.map((item) => item.symbol);

  test(`${chapter} explorer: the card is the idea and the formula card, without formula`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    const texts = readJson(`../../i18n/${chapter}.${lang}.json`);
    await openCard(page, entry, 'explorer', FINISHED);
    const card = page.locator('.notebook-formula.filled .notebook-card');

    await expect(card).toBeVisible();
    await expect(card.locator('.notebook-card-idea')).toHaveText(shown(texts[`${chapter}.card.idea`].explorer));
    await expect(card.locator('.formula, dl, .more')).toHaveCount(0);
    expect((await screen(page)).notebook.card).toBe(data.card.formula);
    await expectAxeAndTargets(page, errors);
  });

  test(`${chapter} enthusiast: the formula opens from the card's tell-me-more`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openCard(page, entry, 'enthusiast', FINISHED);
    const card = page.locator('.notebook-card');

    await expect(card.locator('.formula')).toHaveCount(0);
    await card.locator('.more').tap();
    await expect(card.locator('.formula')).toHaveCount(1);
    await expect(card.locator('dl dt')).toHaveText(symbols);
    await expectAxeAndTargets(page, errors);
  });

  test(`${chapter} researcher: the formula and the two sources show without a tap`, async ({ page }, testInfo) => {
    const lang = langOf(testInfo);
    const errors = trackConsoleErrors(page);
    const ui = readJson(`../../i18n/ui.${lang}.json`);
    await openCard(page, entry, 'researcher', FINISHED);
    const card = page.locator('.notebook-card');

    await expect(card.locator('.formula')).toHaveCount(1);
    await expect(card.locator('dl dt')).toHaveText(symbols);
    await expect(card.locator('.more')).toHaveCount(0);
    const sourceTemplate = ui['notebook.card.source'];
    await expect(card.locator('.chapter-source')).toHaveText([
      fill(sourceTemplate, data.card.experiment),
      fill(sourceTemplate, data.card.source),
    ]);
    await expectAxeAndTargets(page, errors);
  });

  test(`${chapter} unfinished: the slot stays an empty dashed placeholder`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await openCard(page, entry, 'researcher', { stage: 'bench' });

    await expect(page.locator('.notebook-formula')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.notebook-card')).toHaveCount(0);
    expect((await screen(page)).notebook.card).toBeNull();
    expectNoConsoleErrors(errors);
  });
}

test('ch01 researcher card fits at 320 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openCard(page, CASES[0], 'researcher', FINISHED);
  await setTextScale(page, 2);

  const card = await page.locator('.notebook-card').boundingBox();
  const panel = await page.locator('#notebook-panel').boundingBox();
  expect(card.x + card.width).toBeLessThanOrEqual(panel.x + panel.width);
  await expectNoHorizontalScroll(page);
  expectNoConsoleErrors(errors);
});

test('ch01 finished by the verdict also gets the card', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openCard(page, CASES[0], 'explorer', { stage: 'verdict', prediction: 'line', finished: true });

  await expect(page.locator('.notebook-formula.filled .notebook-card')).toBeVisible();
  expect((await screen(page)).notebook.card).toBe('planck');
  expectNoConsoleErrors(errors);
});
