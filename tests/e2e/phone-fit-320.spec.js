import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { openChapterBench } from './helpers/chapter-bench.js';
import { chooseBenchView } from './helpers/schematic.js';
import { readChapter } from './helpers/historical.js';
import { screen, waitForGame } from './helpers/game.js';

test.use({ hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const ALL_CH05 = readChapter('ch05').anecdotes.map((anecdote) => `ch05/${anecdote.id}`);

async function seedFinishedCh05(page) {
  const snapshot = {
    stage: 'history',
    hypothesis: 'classical',
    prediction: null,
    tried: ['classical', 'bohr'],
    temperature: null,
    challenges: [],
    finished: true,
  };
  const progress = {
    version: 1,
    chapter: 'ch05',
    snapshot,
    notebook: { found: ALL_CH05, seen: ALL_CH05 },
  };
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify(progress)]);
}

async function openSeededNotebook(page) {
  await seedFinishedCh05(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch05')]);
  await waitForGame(page);
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#notebook-open');
  await expect(page.locator('#notebook-panel')).toBeVisible();
}

test('the bench view switch keeps every word whole at 320 px with text at 200 %', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await openChapterBench(page, 'ch01');
  await chooseBenchView(page, 'schematic');
  await setTextScale(page, 2);

  for (const id of ['bench-switch-schematic', 'bench-switch-3d']) {
    const result = await page.locator(`#${id}`).evaluate((button) => {
      const lineCount = () => {
        const range = document.createRange();
        range.selectNodeContents(button);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
      };
      const wrapped = lineCount();
      button.style.overflowWrap = 'normal';
      button.style.wordBreak = 'normal';
      const whole = lineCount();
      button.style.overflowWrap = '';
      button.style.wordBreak = '';
      return { wrapped, whole, fits: button.scrollWidth <= button.clientWidth };
    });
    expect(result.wrapped).toBe(result.whole);
    expect(result.fits).toBe(true);
  }

  const boxes = await page.locator('#bench-switch, #bench-switch-schematic, #bench-switch-3d').evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().toJSON()),
  );
  const [row, ...buttons] = boxes;
  for (const box of buttons) {
    expect(box.left).toBeGreaterThanOrEqual(row.left - 1);
    expect(box.right).toBeLessThanOrEqual(row.right + 1);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expectNoConsoleErrors(errors);
});

test('a ten-page notebook count stays inside the sheet at 320 px with text at 200 %', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 568 });
  await openSeededNotebook(page);
  await setTextScale(page, 2);

  await expect(page.locator('#notebook-count')).toHaveText(/^10\D+10$/);
  const panel = await page.locator('#notebook-panel').boundingBox();
  const count = await page.locator('#notebook-count').boundingBox();
  expect(count.x + count.width).toBeLessThanOrEqual(panel.x + panel.width + 0.5);
  expect(count.x).toBeGreaterThanOrEqual(panel.x);
  const fits = await page.locator('#notebook-count').evaluate((node) => node.scrollWidth <= node.clientWidth);
  expect(fits).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await setTextScale(page, 1);
  const wide = await page.locator('#notebook-panel').boundingBox();
  const beside = await page.locator('#notebook-count').boundingBox();
  const title = await page.locator('#notebook-panel .notebook-head h2').boundingBox();
  expect(beside.x + beside.width).toBeLessThanOrEqual(wide.x + wide.width + 0.5);
  expect(beside.x).toBeGreaterThanOrEqual(wide.x);
  expect(beside.y).toBeGreaterThanOrEqual(title.y);
  expect(beside.y).toBeLessThanOrEqual(title.y + title.height);
  expectNoConsoleErrors(errors);
});
