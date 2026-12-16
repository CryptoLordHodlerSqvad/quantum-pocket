import { test, expect } from './helpers/cards-test.js';

test('webgl2 context is available', async ({ page }) => {
  await page.goto('tests/e2e/fixtures/blank.html');
  const result = await page.evaluate(() => {
    const gl = document.getElementById('c').getContext('webgl2');
    return { available: gl !== null, version: gl ? gl.getParameter(gl.VERSION) : '' };
  });
  expect(result.available).toBe(true);
  expect(result.version).toContain('WebGL 2');
});
