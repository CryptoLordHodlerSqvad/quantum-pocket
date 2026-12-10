import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import {
  expectNoConsoleErrors,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function setTemperature(page, value) {
  await page.evaluate((next) => {
    const range = document.querySelector('#explore-temperature');
    range.value = String(next);
    range.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

async function reachExplore(page) {
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

test('resume: a reload reopens the chapter at the saved hypotheses stage', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.reload();
  await page.tap('#chapter-entry');
  await expectStage(page, 'hypotheses');
  const lang = await page.evaluate(() => document.documentElement.lang);
  const ui = JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));
  await expect(page.locator('#chapter-step')).toContainText(ui['chapter.step1']);
  expectNoConsoleErrors(errors);
});

test('resume: explore temperature and challenges survive a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);
  await setTemperature(page, 2900);
  expect((await screen(page)).explore.challenges).toContain('micron');

  await page.reload();
  await page.tap('#chapter-entry');
  await expectStage(page, 'explore');
  const { explore } = await screen(page);
  expect(explore.temperature).toBe(2900);
  expect(explore.challenges).toContain('micron');
  expectNoConsoleErrors(errors);
});

test('resume: the chapter plays when localStorage throws', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('storage blocked');
      },
    });
  });
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  expectNoConsoleErrors(errors);
});
