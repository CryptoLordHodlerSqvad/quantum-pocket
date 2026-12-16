import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter11, playToVerdict, settleStamp } from './helpers/ch11.js';
import { expectNoConsoleErrors, expectStaticFrame, trackConsoleErrors } from './helpers/page-checks.js';

async function reachVerdict(page) {
  await openChapter11(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'woottersZurek', 'shrinks');
}

async function dotCount(page) {
  return page.evaluate(() => document.querySelector('path.ch11-dots').getAttribute('d').match(/M/g).length);
}

async function dotCommands(page) {
  const d = await page.locator('path.ch11-dots').getAttribute('d');
  return d.match(/M[^M]*/g);
}

test('the moment of wonder shows electrons one frame at a time, the dots of a smaller count stay', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachVerdict(page);
  await expect(page.locator('.chapter-stamp ~ #ch11-electrons')).toHaveCount(1);
  await expect(page.locator('.ch11-frame')).toHaveCount(5);
  await expect(page.locator('[data-count="10"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => dotCount(page)).toBe(10);

  await page.tap('[data-count="3000"]');
  await expect.poll(async () => (await screen(page)).electrons).toBe(3000);
  await expect(page.locator('.ch11-frame[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator('[data-count="3000"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => dotCount(page)).toBe(3000);
  await expect(page.locator('#ch11-electrons-live')).toHaveText(
    await expectedTextInPage(page, 'ch11.electrons.shown', 'explorer', { count: 3000 }),
  );
  const smaller = await dotCommands(page);

  await page.tap('[data-count="70000"]');
  await expect.poll(() => dotCount(page)).toBe(70000);
  expect((await dotCommands(page)).slice(0, 3000)).toEqual(smaller);
  await expectStaticFrame(page);

  await settleStamp(page);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
