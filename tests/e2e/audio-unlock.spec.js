import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

test('the first tap creates and starts the audio context', async ({ page }) => {
  await page.addInitScript(() => {
    window.__contexts = [];
    const RealAudioContext = window.AudioContext;
    window.AudioContext = class extends RealAudioContext {
      constructor(...args) {
        super(...args);
        window.__contexts.push(this);
      }
    };
  });
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));

  await expect.poll(() => page.evaluate(() => window.__contexts.length)).toBe(0);

  await page.tap('#chapter-entry');
  await expect
    .poll(() => page.evaluate(() => window.__contexts.map((context) => context.state)))
    .toEqual(['running']);

  await page.tap('#chapter-action');
  await expect.poll(() => page.evaluate(() => window.__contexts.length)).toBe(1);
  expectNoConsoleErrors(errors);
});
