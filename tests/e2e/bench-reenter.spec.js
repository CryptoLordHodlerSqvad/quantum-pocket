import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { centre, press } from './helpers/drag.js';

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

test('bench re-entry: three leaves and returns, then one long drag shows one ghost and mounts once', async ({
  page,
  browserName,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  for (let i = 0; i < 3; i += 1) {
    await page.goBack();
    await expectStage(page, 'hypotheses');
    await page.tap('.chapter-card[data-hypothesis="wien"] button');
    await expectStage(page, 'bench');
  }

  const from = await centre(page, '[data-instrument="cavity"]');
  const to = await centre(page, '[data-slot="source"]');
  const release = await press(page, browserName, from, 600, to);
  await expect(page.locator('.bench-ghost')).toHaveCount(1);
  await release();

  await expect(page.locator('.bench-ghost')).toHaveCount(0);
  await expect.poll(async () => (await screen(page)).bench.slots).toEqual({ source: 'cavity' });
  expectNoConsoleErrors(errors);
});

test('leaving the bench during a drag removes the ghost', async ({ page, browserName }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);

  const from = await centre(page, '[data-instrument="cavity"]');
  const to = await centre(page, '[data-slot="source"]');
  const release = await press(page, browserName, from, 600, to);
  await expect(page.locator('.bench-ghost')).toHaveCount(1);

  await page.evaluate(() => history.back());
  await expectStage(page, 'hypotheses');
  await expect(page.locator('.bench-ghost')).toHaveCount(0);
  await release();
  expectNoConsoleErrors(errors);
});

test('leaving the bench removes the drawer drag listeners', async ({ page }) => {
  await page.addInitScript(() => {
    const live = { count: 0 };
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    const counted = (target, type) => type === 'pointerdown' && target.classList?.contains('chapter-bench');
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      if (counted(this, type) && !options?.signal?.aborted) {
        live.count += 1;
        options?.signal?.addEventListener('abort', () => { live.count -= 1; }, { once: true });
      }
      return add.call(this, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      if (counted(this, type)) live.count -= 1;
      return remove.call(this, type, fn, options);
    };
    window.__benchDownListeners = () => live.count;
  });
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachBench(page);
  const listeners = () => page.evaluate(() => window.__benchDownListeners());
  await expect.poll(listeners).toBe(1);

  for (let i = 0; i < 3; i += 1) {
    await page.goBack();
    await expectStage(page, 'hypotheses');
    await expect.poll(listeners).toBe(0);
    await page.tap('.chapter-card[data-hypothesis="wien"] button');
    await expectStage(page, 'bench');
    await expect.poll(listeners).toBe(1);
  }
  expectNoConsoleErrors(errors);
});
