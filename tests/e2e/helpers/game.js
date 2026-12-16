import { expect } from '@playwright/test';

export async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

export async function waitForGame(page) {
  await page.waitForFunction(() => Boolean(window.__game));
}

export async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

export async function expectAsked(page) {
  await expect.poll(async () => ['predict', 'nature'].includes((await screen(page)).stage)).toBe(true);
  return (await screen(page)).stage === 'predict';
}

export async function reachBench(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
  await expectStage(page, 'bench');
}
