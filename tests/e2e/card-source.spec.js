import { readFileSync } from 'node:fs';
import { test, expect, stripSteps } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { expectStage, screen } from './helpers/game.js';

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

const ch01 = readJson('../../data/chapters/ch01.json');
const CARD = '.chapter-card[data-hypothesis="wien"]';
const TEST = `${CARD} button:not(.term)`;

async function openHypotheses(page, depth) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

function testButtonTop(page) {
  return page.locator(TEST).evaluate((button) => {
    const card = button.closest('.chapter-card');
    return button.getBoundingClientRect().top - card.getBoundingClientRect().top;
  });
}

test('at explorer the source waits behind a summary below the test button', async ({ page, browser }, testInfo) => {
  const errors = trackConsoleErrors(page);
  await openHypotheses(page, 'researcher');
  const sourceTop = await testButtonTop(page);
  await expect(page.locator(`${CARD} .chapter-source`)).toBeVisible();
  await expect(page.locator(`${CARD} .chapter-card-source`)).toHaveCount(0);

  const context = await browser.newContext(testInfo.project.use);
  await stripSteps(context);
  const explorer = await context.newPage();
  const explorerErrors = trackConsoleErrors(explorer);
  await openHypotheses(explorer, 'explorer');
  page = explorer;
  const lang = await page.evaluate(() => document.documentElement.lang);
  const ui = readJson(`../../i18n/ui.${lang}.json`);
  await expect(page.locator('.chapter-card .chapter-source').first()).toBeHidden();
  await expect(page.locator(`${CARD} button:not(.term)`)).toHaveCount(1);
  expect(await testButtonTop(page)).toBeLessThan(sourceTop);
  await expect(page.locator(`${CARD} > .chapter-card-source > summary`)).toHaveText(
    ui['action.source'],
  );

  await page.locator(`${CARD} .chapter-card-source > summary`).tap();
  await expect(page.locator(`${CARD} .chapter-source`)).toHaveText(
    ui['chapter.source'].replace('{source}', ch01.hypotheses[0].source),
  );
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(explorerErrors);
  expectNoConsoleErrors(errors);
  await context.close();
});

test('at enthusiast the source stays visible on the card', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openHypotheses(page, 'enthusiast');
  await expect(page.locator(`${CARD} > .chapter-source`)).toBeVisible();
  await expect(page.locator(`${CARD} .chapter-card-source`)).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
