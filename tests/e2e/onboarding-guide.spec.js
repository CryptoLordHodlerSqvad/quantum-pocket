import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { waitForGame, expectStage, screen } from './helpers/game.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoHorizontalScroll } from './helpers/page-checks.js';

const KEY = 'quantum-pocket.onboarding';
const GUIDE = JSON.parse(readFileSync(new URL('../../data/guide.json', import.meta.url), 'utf8'));
const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));

test.use({ storageState: { cookies: [], origins: [] } });
test.setTimeout(120000);

async function textsOf(page) {
  const lang = (await page.evaluate(() => document.documentElement.lang)).slice(0, 2);
  return { ...read(`ui.${lang}`), ...read(`ch01.${lang}`) };
}

function guideText(texts, id) {
  const entry = GUIDE.entries.find((item) => item.id === id);
  const raw = texts[`guide.${id}`];
  const base = typeof raw === 'string' ? raw : raw.explorer;
  return Object.entries(entry.params ?? {}).reduce((text, [name, key]) => text.replace(`{${name}}`, texts[key]), base);
}

async function storedOnboarding(page) {
  return page.evaluate((key) => localStorage.getItem(key), KEY);
}

async function openFirstGuide(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#intro-skip');
}

async function ack(page, texts, id) {
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, id));
  await page.tap('#guide-ok');
}

async function toBet(page) {
  await openFirstGuide(page);
  const texts = await textsOf(page);
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'start'));
  await page.tap('#main-action');
  await expectStage(page, 'read');
  await ack(page, texts, 'depth');
  await ack(page, texts, 'header');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'play'));
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await ack(page, texts, 'task');
  if (await page.locator('#step-task button.term').count()) await ack(page, texts, 'terms');
  if (await page.locator('.step-told').count()) await ack(page, texts, 'told');
  await ack(page, texts, 'chart');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'bet'));
  return texts;
}

test('first visit: the guide walks chapter 1 step 1 one control at a time', async ({ page }) => {
  await openFirstGuide(page);
  const texts = await textsOf(page);
  await expect(page.locator('#guide')).toBeVisible();
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'start'));
  await expect(page.locator('#main-action')).toHaveClass(/guide-target/);

  await page.tap('#main-action');
  await expectStage(page, 'read');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'depth'));
  await expect(page.locator('.depth-card').first()).toHaveClass(/guide-target/);
  await expect(page.locator('#chapter-action')).toHaveClass(/guide-later/);

  await ack(page, texts, 'depth');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'header'));
  await ack(page, texts, 'header');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'play'));
  await expect(page.locator('#chapter-action')).toHaveClass(/guide-target/);
  await expect(page.locator('.guide-later')).toHaveCount(0);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expect.poll(async () => (await screen(page)).steps.id).toBe('paschen');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'task'));
  await expect(page.locator('[data-bet]').first()).toHaveClass(/guide-later/);

  await ack(page, texts, 'task');
  if (await page.locator('#step-task button.term').count()) await ack(page, texts, 'terms');
  if (await page.locator('.step-told').count()) await ack(page, texts, 'told');
  await ack(page, texts, 'chart');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'bet'));
  await expect(page.locator('[data-bet="unknown"]')).toHaveClass(/guide-target/);
  await expect(page.locator('[data-bet="unknown"]')).toBeVisible();

  await page.tap('[data-bet="unknown"]');
  await expect(page.locator('.step-result')).toBeVisible();
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'result'));
  await ack(page, texts, 'result');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'next'));
  await expect(page.locator('#step-next')).toHaveClass(/guide-target/);

  await page.tap('#step-next');
  await expect(page.locator('#guide')).toBeHidden();
  await expect.poll(async () => (await screen(page)).steps.id).toBe('lummerPringsheim');
  expect(await storedOnboarding(page)).toBe('done');

  await page.reload();
  await waitForGame(page);
  await expect(page.locator('#intro')).toBeHidden();
  await expect(page.locator('#guide')).toBeHidden();
});

test('skip: the guide ends at once and the controls are free', async ({ page }) => {
  await openFirstGuide(page);
  await page.tap('#guide-skip');
  await expect(page.locator('#guide')).toBeHidden();
  expect(await storedOnboarding(page)).toBe('done');

  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  const bets = page.locator('[data-bet]');
  await expect(bets).toHaveCount(3);
  for (let index = 0; index < 3; index++) await expect(bets.nth(index)).toBeVisible();
  await expect(page.locator('.guide-later')).toHaveCount(0);
});

test('replay: How to play reopens the intro and then the guide', async ({ page }) => {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.evaluate((key) => localStorage.setItem(key, 'done'), KEY);
  await page.reload();
  await waitForGame(page);
  await expect(page.locator('#intro')).toBeHidden();
  const texts = await textsOf(page);

  await page.tap('#how-to-play');
  await expect(page.locator('#intro')).toBeVisible();
  await page.tap('#intro-skip');
  await expect(page.locator('#guide')).toBeVisible();
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'start'));
});

test('the bubble on the step screen has no accessibility violations, light and dark', async ({ page }) => {
  await toBet(page);
  await expectNoAxeViolations(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoAxeViolations(page);
});

test('at 360 x 640 the guide does not cover the bet buttons', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await toBet(page);
  const guide = await page.locator('#guide').boundingBox();
  for (let index = 0; index < 3; index++) {
    const box = await page.locator('[data-bet]').nth(index).boundingBox();
    const apart = box.x + box.width <= guide.x || box.x >= guide.x + guide.width
      || box.y + box.height <= guide.y || box.y >= guide.y + guide.height;
    expect(apart).toBe(true);
  }
  const skip = await page.locator('#guide-skip').boundingBox();
  expect(skip.height).toBeGreaterThanOrEqual(44);
  await expectNoHorizontalScroll(page);
});
