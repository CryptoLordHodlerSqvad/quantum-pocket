import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const ui = (lang) => JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function reachBench(page) {
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="wien"] button');
  await expectStage(page, 'bench');
}

async function readFit(page) {
  return page.evaluate(() => {
    const band = document.querySelector('.chapter-band').getBoundingClientRect();
    const bottomOf = (selector) =>
      Math.max(
        ...[...document.querySelectorAll(selector)].map((el) => el.getBoundingClientRect().bottom),
      );
    return {
      scrollTop: document.querySelector('#chapter').scrollTop,
      bandTop: band.top,
      slotBottom: bottomOf('.bench-slot'),
      toolBottom: bottomOf('.bench-tool'),
      actionHeight: document.querySelector('#chapter-action').getBoundingClientRect().height,
      innerHeight: window.innerHeight,
    };
  });
}

for (const height of [640, 740]) {
  test.describe(`360x${height}`, () => {
    test.use({ viewport: { width: 360, height } });

    test(`bench fit: places and instruments sit above the band at 360×${height}`, async ({
      page,
    }) => {
      const errors = trackConsoleErrors(page);
      await page.goto('./?seed=7');
      await reachBench(page);

      const before = await readFit(page);
      expect(before.scrollTop).toBe(0);
      expect(before.slotBottom).toBeLessThanOrEqual(before.bandTop);
      expect(before.toolBottom).toBeLessThanOrEqual(before.bandTop);
      expect(before.bandTop).toBeGreaterThanOrEqual(before.innerHeight - 100);
      expect(before.actionHeight).toBeLessThanOrEqual(60);

      await page.tap('[data-instrument="cavity"]');
      await page.tap('[data-slot="source"]');
      const mounted = await readFit(page);
      expect(mounted.toolBottom).toBeLessThanOrEqual(mounted.bandTop);
      expectNoConsoleErrors(errors);
    });
  });
}

test.describe('short 3D box', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test('bench fit: on a short 3D box reset view is a compact icon button', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('./?seed=7');
    await reachBench(page);
    await page.tap('.bench-turn-right');

    const reset = page.locator('.bench-reset');
    await expect(reset).toBeVisible();
    expect((await page.locator('.bench-stage').boundingBox()).height).toBeLessThan(200);
    const box = await reset.boundingBox();
    for (const side of [box.width, box.height]) {
      expect(side).toBeGreaterThanOrEqual(44);
      expect(side).toBeLessThanOrEqual(48);
    }
    expect(await reset.textContent()).toBe('');
    await expect(reset.locator('svg')).toHaveCount(1);
    const lang = await page.evaluate(() => document.documentElement.lang);
    await expect(reset).toHaveAttribute('aria-label', ui(lang)['bench.resetView']);
    expectNoConsoleErrors(errors);
  });
});
