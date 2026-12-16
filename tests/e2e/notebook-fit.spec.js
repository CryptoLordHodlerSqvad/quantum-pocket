import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';

test.use({ hasTouch: true });

async function openNotebook(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
}

test('every notebook tab fits inside the tab strip at 360 px', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await openNotebook(page);

  const fits = await page.evaluate(() => {
    const strip = document.querySelector('#notebook-panel .notebook-tabs').getBoundingClientRect();
    return [...document.querySelectorAll('[role="tab"]')].map((tab) => {
      const box = tab.getBoundingClientRect();
      return {
        clipped: tab.scrollHeight > tab.clientHeight + 1,
        above: box.top < strip.top - 1,
        below: box.bottom > strip.bottom + 1,
      };
    });
  });
  expect(fits.length).toBeGreaterThan(0);
  for (const tab of fits) {
    expect(tab).toEqual({ clipped: false, above: false, below: false });
  }
  expectNoConsoleErrors(errors);
});

test('the notebook head stays compact and the pages keep room at 320 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openNotebook(page);
  await setTextScale(page, 2);

  const count = await page.locator('#notebook-count').evaluate((node) => ({
    height: node.getBoundingClientRect().height,
    lineHeight: parseFloat(getComputedStyle(node).lineHeight),
  }));
  expect(count.height).toBeLessThan(count.lineHeight * 2.2);

  const list = await page.locator('.notebook-list').evaluate((node) => node.clientHeight);
  expect(list).toBeGreaterThanOrEqual(120);
  expectNoConsoleErrors(errors);
});

test('the notebook count sits beside the title and the pages show at least 8 lines at 360 px with 200 % text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await openNotebook(page);
  await setTextScale(page, 2);

  const lineHeight = await page.locator('.notebook-page p').first().evaluate((node) =>
    parseFloat(getComputedStyle(node).lineHeight),
  );
  const list = await page.locator('.notebook-list').evaluate((node) => node.clientHeight);
  expect(list).toBeGreaterThanOrEqual(lineHeight * 8);

  const title = await page.locator('#notebook-panel .notebook-head h2').boundingBox();
  const count = await page.locator('#notebook-count').boundingBox();
  expect(count.y).toBeGreaterThanOrEqual(title.y);
  expect(count.y).toBeLessThanOrEqual(title.y + title.height);
  expectNoConsoleErrors(errors);
});
