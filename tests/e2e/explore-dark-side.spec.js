import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { reachExplore } from './helpers/explore.js';
import { screen } from './helpers/game.js';

const MIN_DARK_RATIO = 1.9;
const MIN_LIGHT_RATIO = 12;

function medianEdgeRatio(b64) {
  return (async () => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    const at = (x, y) => [0, 1, 2].map((k) => data[(y * width + x) * 4 + k]);
    const linear = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
    const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    const margin = 12;
    const bg = at(width - 4 * margin, 4 * margin);
    const isObject = (x, y) => at(x, y).reduce((sum, c, k) => sum + Math.abs(c - bg[k]), 0) > 12;
    const rows = [];
    for (let y = Math.round(height * 0.22); y < height - margin; y++) {
      for (let x = margin; x < width - margin; x++) {
        if (isObject(x, y)) {
          rows.push({ x, y });
          break;
        }
      }
    }
    if (rows.length === 0) return 0;
    const top = rows[0].y;
    const span = rows[rows.length - 1].y - top;
    const ratios = rows
      .filter(({ y }) => y >= top + 0.6 * span && y <= top + 0.75 * span)
      .map(({ x, y }) => {
        const [a, b] = [luminance(at(x + 4, y)), luminance(bg)];
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      })
      .sort((a, b) => a - b);
    return ratios[Math.floor(ratios.length / 2)];
  })();
}

async function sideEdgeRatio(page) {
  const png = await page.locator('#explore-box').screenshot();
  return page.evaluate(medianEdgeRatio, png.toString('base64'));
}

test('explore: the cavity takes the dark shade on a dark page and its shaded side stays apart from the background', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('./?seed=7');
  await reachExplore(page);
  expect((await screen(page)).explore.scene.shade).toBe('dark');
  await expect.poll(() => sideEdgeRatio(page)).toBeGreaterThanOrEqual(MIN_DARK_RATIO);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(async () => (await screen(page)).explore.scene.shade).toBe('light');
  await expect.poll(() => sideEdgeRatio(page)).toBeGreaterThanOrEqual(MIN_LIGHT_RATIO);
  expectNoConsoleErrors(errors);
});
