import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function openLab(page) {
  await page.tap('#main-action');
  await expect.poll(async () => (await screen(page)).screen).toBe('lab');
}

test('a horizontal drag and the rotate buttons turn the orbital on screen', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  await expect
    .poll(async () => (await screen(page)).points, { timeout: 30000 })
    .toBe(20000);
  const before = (await screen(page)).orientation;
  const canvas = await page.locator('#scene').boundingBox();
  await page.mouse.move(canvas.x + 20, canvas.y + 20);
  await page.mouse.down();
  await page.mouse.move(canvas.x + 60, canvas.y + 20);
  await page.mouse.up();
  const dragged = (await screen(page)).orientation;
  expect(dragged.some((value, i) => Math.abs(value - before[i]) > 0.01)).toBe(true);
  await page.locator('#lab button[data-turn="left"]').tap();
  const turned = (await screen(page)).orientation;
  expect(turned.some((value, i) => Math.abs(value - dragged[i]) > 0.01)).toBe(true);
  expectNoConsoleErrors(errors);
});

test('closing the lab stops the sampler and reopening starts again from zero', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await openLab(page);
  await expect
    .poll(async () => (await screen(page)).points, { timeout: 30000 })
    .toBe(20000);
  await page.goBack();
  await expect.poll(async () => (await screen(page)).screen).toBe('shell');
  await page.waitForTimeout(1000);
  await openLab(page);
  expect((await screen(page)).points).toBeLessThan(20000);
  expectNoConsoleErrors(errors);
});
