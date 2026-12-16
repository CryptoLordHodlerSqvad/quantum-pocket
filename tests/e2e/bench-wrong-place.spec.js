import { readFile } from 'node:fs/promises';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, reachBench } from './helpers/game.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function uiTexts(page) {
  const lang = await page.evaluate(() => document.documentElement.lang.split('-')[0]);
  const file = new URL(`../../i18n/ui.${lang}.json`, import.meta.url);
  return JSON.parse(await readFile(file, 'utf8'));
}

async function expectHint(page, key) {
  await expect.poll(async () => (await screen(page)).bench.hint).toBe(key);
}

test('the first-tap line goes when an instrument is picked', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const cavityName = await page
    .locator('[data-instrument="cavity"] .bench-tool-name')
    .textContent();
  await page.tap('[data-slot="source"]');
  await expect(page.locator('#bench-status')).toContainText(cavityName);

  await page.tap('[data-instrument="thermopile"]');
  await expect(page.locator('#bench-status')).toHaveText('');
  await expectHint(page, 'bench.hintPlace');
  expectNoConsoleErrors(errors);
});

test('a wrong place names the place of the instrument in hand', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  const texts = await uiTexts(page);
  const line = texts['bench.itsPlace'].replace('{slot}', texts['bench.slot.detector']);

  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="source"]');
  await expectHint(page, 'bench.itsPlace');
  await expect(page.locator('.bench-hint')).toHaveText(line);
  await expect(page.locator('#bench-status')).toHaveText(line);
  const state = await screen(page);
  expect(state.bench.selected).toBe('thermopile');
  expect(state.bench.slots.source).toBeFalsy();

  await page.tap('[data-slot="detector"]');
  const placed = await screen(page);
  expect(placed.bench.slots.detector).toBe('thermopile');
  expect(placed.bench.hint).not.toBe('bench.itsPlace');
  expectNoConsoleErrors(errors);
});

test('picking again clears the wrong-place line', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  await page.tap('[data-instrument="thermopile"]');
  await page.tap('[data-slot="source"]');
  await expectHint(page, 'bench.itsPlace');

  await page.tap('[data-instrument="cavity"]');
  await expectHint(page, 'bench.hintPlace');
  await expect(page.locator('#bench-status')).toHaveText('');
  expectNoConsoleErrors(errors);
});
