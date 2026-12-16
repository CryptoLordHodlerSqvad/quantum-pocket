import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { waitForGame } from './helpers/game.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoHorizontalScroll } from './helpers/page-checks.js';

const KEY = 'quantum-pocket.onboarding';

const ui = (lang) => JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));

async function langOf(page) {
  return page.evaluate(() => document.documentElement.lang);
}

async function storedOnboarding(page) {
  return page.evaluate((key) => localStorage.getItem(key), KEY);
}

async function expectTitle(page, key) {
  const lang = await langOf(page);
  await expect(page.locator('#intro-title')).toHaveText(ui(lang)[key]);
}

test.describe('first visit', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('the intro walks three pages and Start stores guide', async ({ page }) => {
    await page.goto('./?seed=7');
    await waitForGame(page);
    await expect(page.locator('#intro')).toBeVisible();
    await expectTitle(page, 'intro.who.title');
    await expectNoAxeViolations(page);
    await page.tap('#intro-next');
    await page.tap('#intro-next');
    await expectTitle(page, 'intro.time.title');
    await expect(page.locator('#intro-next')).toHaveText(ui(await langOf(page))['action.start']);
    await page.tap('#intro-next');
    await expect(page.locator('#intro')).toBeHidden();
    expect(await storedOnboarding(page)).toBe('guide');
    await page.reload();
    await waitForGame(page);
    await expect(page.locator('#intro')).toBeHidden();
  });

  test('Skip stores guide and How to play reopens the intro on page one', async ({ page }) => {
    await page.goto('./?seed=7');
    await waitForGame(page);
    await page.tap('#intro-skip');
    await expect(page.locator('#intro')).toBeHidden();
    expect(await storedOnboarding(page)).toBe('guide');
    await page.tap('#how-to-play');
    await expect(page.locator('#intro')).toBeVisible();
    await expectTitle(page, 'intro.who.title');
    expect(await storedOnboarding(page)).toBeNull();
  });

  test('every intro page fits a 360 x 640 phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('./?seed=7');
    await waitForGame(page);
    for (let index = 0; index < 3; index++) {
      for (const selector of ['#intro-next', '#intro-skip']) {
        const box = await page.locator(selector).boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height).toBeLessThanOrEqual(640);
      }
      await expectNoHorizontalScroll(page);
      if (index < 2) await page.tap('#intro-next');
    }
  });
});

test('a returning player sees no intro', async ({ page }) => {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await expect(page.locator('#intro')).toBeHidden();
});
