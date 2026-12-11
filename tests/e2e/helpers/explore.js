import { expect } from '@playwright/test';
import { assembleBench } from './bench.js';

export async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

export async function advance(page, ms) {
  await page.evaluate((amount) => window.__game.advanceTime(amount), ms);
}

export async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

export async function setTemperature(page, value) {
  await page.evaluate((next) => {
    const range = document.querySelector('#explore-temperature');
    range.value = String(next);
    range.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

export async function reachExplore(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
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
