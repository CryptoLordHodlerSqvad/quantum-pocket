import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function sceneTouchAction(page) {
  return page.evaluate(() => getComputedStyle(document.getElementById('scene')).touchAction);
}

test('the canvas area scrolls on reading screens and blocks touch only in the lab', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await expect(page.locator('#main-action')).toBeVisible();
  expect(await sceneTouchAction(page)).not.toBe('none');
  await page.tap('#lab-entry');
  await expect.poll(() => sceneTouchAction(page)).toBe('none');
  await page.goBack();
  await expect(page.locator('#main-action')).toBeVisible();
  expect(await sceneTouchAction(page)).not.toBe('none');
  expectNoConsoleErrors(errors);
});
