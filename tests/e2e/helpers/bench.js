import { expect } from '@playwright/test';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

export async function assembleBench(page) {
  if (!(await screen(page)).bench.ready) {
    await page.tap('[data-instrument="cavity"]');
    await page.tap('[data-slot="source"]');
    await page.tap('[data-instrument="thermopile"]');
    await page.tap('[data-slot="detector"]');
  }
  await page.tap('#chapter-action');
  await expect.poll(async () => (await screen(page)).stage).toBe('predict');
}
