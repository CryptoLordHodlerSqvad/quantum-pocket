import { test, expect } from './helpers/cards-test.js';
import { reachExplore, waitForSampled } from './helpers/ch08.js';
import { BLOCK_LIMIT_MS, smallestWindowGap } from './helpers/main-thread.js';

// Positive control for the touch check: a 150 ms block on each sampling request must be seen by it.
test('a 150 ms block on the main thread at each sampling request fails the touch check', async ({ page }) => {
  test.setTimeout(240000);

  await page.addInitScript(() => {
    const add = Worker.prototype.addEventListener;
    let lastId;
    Worker.prototype.addEventListener = function addEventListener(type, listener, options) {
      if (type !== 'message') return add.call(this, type, listener, options);
      const blocking = (event) => {
        if (event.data.id !== lastId) {
          lastId = event.data.id;
          const end = performance.now() + 150;
          while (performance.now() < end) {}
        }
        listener.call(this, event);
      };
      return add.call(this, type, blocking, options);
    };
  });

  await reachExplore(page);
  await page.tap('#explore-n-more');
  await page.tap('#explore-n-more');
  await waitForSampled(page);

  expect(await smallestWindowGap(page, ['#explore-n-more', '#explore-n-less', '#explore-n-more'], waitForSampled))
    .toBeGreaterThanOrEqual(BLOCK_LIMIT_MS);
});
