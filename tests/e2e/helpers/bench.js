import { expectStage, screen } from './game.js';

export async function assembleBench(page) {
  if (!(await screen(page)).bench.ready) {
    await page.tap('[data-instrument="cavity"]');
    await page.tap('[data-slot="source"]');
    await page.tap('[data-instrument="thermopile"]');
    await page.tap('[data-slot="detector"]');
  }
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
}
