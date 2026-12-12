import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { reachBench } from './helpers/game.js';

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
