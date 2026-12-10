import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

const ch01Data = readJson('../../data/chapters/ch01.json');

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

test('"Tell me more" steps the paragraph through the depths without changing the choice', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const lang = await page.evaluate(() => document.documentElement.lang);
  const chapter = readJson(`../../i18n/ch01.${lang}.json`);
  const ui = readJson(`../../i18n/ui.${lang}.json`);

  await page.tap('[data-depth="explorer"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await expect(page.locator('#chapter-intro')).toHaveText(chapter['ch01.intro'].explorer);

  const more = page.locator('#chapter-intro + .more');
  await more.tap();
  await expect(page.locator('#chapter-intro')).toHaveText(chapter['ch01.intro'].enthusiast);

  await more.tap();
  await expect(page.locator('#chapter-intro')).toHaveText(chapter['ch01.intro'].researcher);

  await more.tap();
  await expect(page.locator('#chapter-intro + .chapter-source')).toContainText(
    ch01Data.intro.source,
  );

  await expect(page.locator('#depth-label')).toHaveText(ui['depth.explorer']);
  expect((await screen(page)).stage).toBe('read');
  expectNoConsoleErrors(errors);
});

test('"Tell me more" on the explore explanation starts from the chosen depth', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const lang = await page.evaluate(() => document.documentElement.lang);
  const chapter = readJson(`../../i18n/ch01.${lang}.json`);

  await page.tap('[data-depth="researcher"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).stage).toBe('hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expect.poll(async () => (await screen(page)).stage).toBe('bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await page.evaluate(() => window.__game.advanceTime(20000));
  await expect.poll(async () => (await screen(page)).stage).toBe('verdict');
  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).stage).toBe('explore');

  const explain = page.locator('#explore-explain');
  const prefix = chapter['ch01.explore.explain'].researcher.split('{')[0].trim();
  await expect(explain).toContainText(prefix);
  await expect(page.locator('#explore-explain + .more')).toBeHidden();

  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).stage).toBe('history');
  const problem = page.locator('.chapter-open-item > p:first-child');
  const tail = chapter['ch01.openProblem'].researcher.split('{day}')[1].trim();
  await expect(problem).toContainText(tail);
  await page.locator('.chapter-open-item > p:first-child + .more').tap();
  await expect(page.locator('.chapter-open-item > p:first-child + p.chapter-source')).toBeVisible();
  await expect(problem).toContainText(tail);
  expectNoConsoleErrors(errors);
});
