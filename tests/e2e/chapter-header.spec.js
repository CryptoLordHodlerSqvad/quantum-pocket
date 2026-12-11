import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const WIDTHS = [360, 412];
const HEIGHT = 740;

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function expectScreen(page, name) {
  await expect.poll(async () => (await screen(page)).screen).toBe(name);
}

async function openChapter(page) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expectScreen(page, 'chapter');
  await expectStage(page, 'read');
}

async function boxOf(page, selector) {
  const box = await page.locator(selector).boundingBox();
  expect(box).not.toBeNull();
  return box;
}

async function expectReadHeader(page) {
  const back = await boxOf(page, '#chapter-back');
  const notebook = await boxOf(page, '#notebook-open');
  const heading = await boxOf(page, '#chapter h1');
  const depth = await boxOf(page, '#depth-label');
  const action = await boxOf(page, '#chapter-action');

  expect(Math.abs(back.y - notebook.y)).toBeLessThanOrEqual(2);
  expect(back.x).toBeLessThan(notebook.x);
  expect(back.y + back.height).toBeLessThanOrEqual(heading.y);
  expect(notebook.y + notebook.height).toBeLessThanOrEqual(heading.y);
  expect(depth.y).toBeGreaterThanOrEqual(heading.y + heading.height);
  expect(action.y).toBeGreaterThanOrEqual(0);
  expect(action.y + action.height).toBeLessThanOrEqual(HEIGHT);
}

for (const width of WIDTHS) {
  test(`chapter header rows and action band fit at ${width}px wide`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width, height: HEIGHT });
    await openChapter(page);
    await expectReadHeader(page);
    await page.evaluate(() => {
      const chapter = document.querySelector('#chapter');
      chapter.scrollTop = chapter.scrollHeight;
    });
    const action = await boxOf(page, '#chapter-action');
    expect(action.y + action.height).toBeLessThanOrEqual(HEIGHT);
    await page.evaluate(() => {
      document.querySelector('#chapter').scrollTop = 0;
    });

    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');
    await page.tap('.chapter-card[data-hypothesis="planck"] button');
    await expectStage(page, 'bench');
    expect(await page.evaluate(() => document.querySelector('#chapter').scrollTop)).toBe(0);
    const heading = await boxOf(page, '#chapter h1');
    expect(heading.y).toBeGreaterThanOrEqual(0);
    expectNoConsoleErrors(errors);
  });
}
