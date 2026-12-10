import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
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
