import { test, expect } from '@playwright/test';
import { screen, expectStage, waitForGame } from './helpers/game.js';

async function startSteps(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await expectStage(page, 'read');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function reachLummerPringsheim(page) {
  await expect.poll(async () => (await screen(page)).steps.id).toBe('paschen');
  await page.tap('[data-bet="yes"]');
  await page.tap('#step-next');
  await expect.poll(async () => (await screen(page)).steps.id).toBe('lummerPringsheim');
}

test.setTimeout(120000);

test('terms in the step question stay inline, not full-width buttons', async ({ page }) => {
  await startSteps(page);
  await reachLummerPringsheim(page);

  const terms = page.locator('#step-ask button.term');
  await expect(terms).toHaveCount(2);
  const ask = await page.locator('#step-ask').boundingBox();
  const lineHeight = parseFloat(await page.locator('#step-ask').evaluate((el) => getComputedStyle(el).lineHeight));
  for (const box of await Promise.all([0, 1].map((i) => terms.nth(i).boundingBox()))) {
    expect(box.height).toBeLessThan(1.6 * lineHeight);
    expect(box.width).toBeLessThan(ask.width / 2);
  }

  for (const box of await page.locator('[data-value]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
    expect(box).toBeGreaterThanOrEqual(44);
  }
});

test('the step question fits in at most three lines at 360 by 640', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startSteps(page);
  await reachLummerPringsheim(page);

  const lines = await page.locator('#step-ask').evaluate((el) => {
    const style = getComputedStyle(el);
    return Math.round(el.getBoundingClientRect().height / parseFloat(style.lineHeight));
  });
  expect(lines).toBeLessThanOrEqual(3);
});
