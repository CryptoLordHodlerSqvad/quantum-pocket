import { test, expect } from '@playwright/test';
import { reachExplore, waitForSampled } from './helpers/ch08.js';
import { BLOCK_LIMIT_MS, smallestTouchLatency } from './helpers/main-thread.js';

// Positive control for the touch check: a 150 ms block in the slice click handler must be seen by it.
test('a 150 ms block in the slice touch handler fails the touch-to-frame check', async ({ page }) => {
  test.setTimeout(240000);

  await page.addInitScript(() => {
    document.addEventListener(
      'click',
      (event) => {
        if (event.target.closest?.('#explore-slice')) {
          const end = performance.now() + 150;
          while (performance.now() < end) {}
        }
      },
      true,
    );
  });

  await reachExplore(page);
  await page.tap('#explore-n-more');
  await page.tap('#explore-n-more');
  await waitForSampled(page);

  expect(
    await smallestTouchLatency(page, ['#explore-n-less', '#explore-n-more', '#explore-n-less'], '#explore-slice', waitForSampled),
  ).toBeGreaterThanOrEqual(BLOCK_LIMIT_MS);
});
