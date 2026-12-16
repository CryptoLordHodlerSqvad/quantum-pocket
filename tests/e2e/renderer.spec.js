import { test, expect } from './helpers/cards-test.js';
import { trackConsoleErrors, expectNoConsoleErrors } from './helpers/page-checks.js';

const FIXTURE = 'tests/e2e/fixtures/renderer.html';

test('renderer draws on demand and survives a lost context', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto(FIXTURE);
  await page.waitForFunction(() => window.__r.info().frame > 0);

  const readFrame = () => page.evaluate(() => window.__r.info().frame);
  let staticFrame = await readFrame();
  for (;;) {
    await page.waitForTimeout(300);
    const next = await readFrame();
    if (next === staticFrame) break;
    staticFrame = next;
  }

  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.__r.info().frame)).toBe(staticFrame);

  await page.evaluate(() => window.__r.lose());
  await page.waitForFunction(() => window.__r.lost());
  await page.evaluate(() => window.__r.restore());
  await page.waitForFunction((before) => window.__r.info().frame > before, staticFrame);

  const info = await page.evaluate(() => window.__r.info());
  expect(info.geometries).toBeGreaterThanOrEqual(1);
  expectNoConsoleErrors(errors);
});

async function tryOnCanvas(page, failure) {
  await page.goto(FIXTURE);
  return page.evaluate(async (kind) => {
    const url = new URL('../../../src/render/renderer.js', location.href).href;
    const { tryCreateRenderer } = await import(url);
    const canvas = document.createElement('canvas');
    canvas.getContext = () => {
      if (kind === 'missing') return null;
      throw new TypeError('unrelated failure');
    };
    try {
      return tryCreateRenderer(canvas) === null ? 'null' : 'renderer';
    } catch (error) {
      return error.message;
    }
  }, failure);
}

test('tryCreateRenderer gives null when there is no WebGL context', async ({ page }) => {
  expect(await tryOnCanvas(page, 'missing')).toBe('null');
});

test('tryCreateRenderer lets any other error through', async ({ page }) => {
  expect(await tryOnCanvas(page, 'other')).toBe('unrelated failure');
});
