import { expect } from '@playwright/test';
import { openChapter5 } from './ch05.js';
import { expectStage, screen } from './game.js';

export async function reachChapter5Bench(page, hypothesis = 'classical') {
  await openChapter5(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap(`.chapter-card[data-hypothesis="${hypothesis}"] button:not(.term)`);
  await expectStage(page, 'bench');
}

export async function tapSchematicSlot(page, slot) {
  const svg = page.locator('.schematic-svg');
  await svg.evaluate((element) => element.scrollIntoView({ block: 'nearest' }));
  const { x, y, width, height } = (await screen(page)).bench.schematic.taps[slot];
  await page.touchscreen.tap(x + width / 2, y + height / 2);
}

export async function chooseBenchView(page, view) {
  const button = page.locator(`#bench-switch-${view}`);
  if ((await button.count()) > 0) await button.tap();
  await expect.poll(async () => (await screen(page)).bench.view).toBe(view);
}
