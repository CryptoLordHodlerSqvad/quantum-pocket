import { test, expect } from '@playwright/test';
import { CAMERA_DISTANCE, CAMERA_FOV } from '../../src/render/camera-view.js';
import { trackConsoleErrors, expectNoConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function framingError(page) {
  const { n, viewWidth } = await screen(page);
  const aspect = await page.locator('#scene').evaluate((el) => el.clientWidth / el.clientHeight);
  const halfHeight = CAMERA_DISTANCE * Math.tan((CAMERA_FOV * Math.PI) / 360);
  const extent = 4 * n * n + 6;
  return Math.abs(viewWidth - 2 * halfHeight * aspect * extent);
}

test('the game camera frames the lab at the distance and FOV of camera-view.js', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await page.tap('#lab-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('lab');
  await expect.poll(() => framingError(page)).toBeLessThanOrEqual(1);
  expectNoConsoleErrors(errors);
});
