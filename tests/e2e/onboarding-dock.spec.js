import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { waitForGame, expectStage, screen } from './helpers/game.js';

const KEY = 'quantum-pocket.onboarding';
const GUIDE = JSON.parse(readFileSync(new URL('../../data/guide.json', import.meta.url), 'utf8'));
const read = (name) => JSON.parse(readFileSync(new URL(`../../i18n/${name}.json`, import.meta.url), 'utf8'));

test.use({ storageState: { cookies: [], origins: [] } });
test.setTimeout(120000);

const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
];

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

function overlaps(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

async function controlHitsGuide(page, selector) {
  const guide = await page.locator('#guide').boundingBox();
  const boxes = await page.locator(selector).evaluateAll((nodes) => nodes.map((node) => {
    const rect = node.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }));
  return boxes.some((box) => box.width > 0 && box.height > 0 && overlaps(box, guide));
}

async function expectClear(page, selector) {
  await expect.poll(() => controlHitsGuide(page, selector)).toBe(false);
}

async function ack(page, texts, id) {
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, id));
  await page.tap('#guide-ok');
}

async function walkToEnd(page, viewport) {
  await page.setViewportSize(viewport);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#intro-skip');
  const texts = await textsOf(page);

  await page.tap('#main-action');
  await expectStage(page, 'read');
  await ack(page, texts, 'depth');
  await ack(page, texts, 'header');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'task'));
  await expectClear(page, '#step-task');
  await ack(page, texts, 'task');
  if (await page.locator('#step-task button.term').count()) {
    await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'terms'));
    await expectClear(page, '#step-task button.term');
    await ack(page, texts, 'terms');
  }
  if (await page.locator('.step-told').count()) {
    await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'told'));
    await expectClear(page, '.step-told');
    await ack(page, texts, 'told');
  }
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'chart'));
  await expectClear(page, '#steps .chart');
  await ack(page, texts, 'chart');

  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'bet'));
  await expectClear(page, '[data-bet]');
  await page.tap('[data-bet="unknown"]');
  await expect(page.locator('.step-result')).toBeVisible();

  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'result'));
  await ack(page, texts, 'result');
  await expect(page.locator('#guide-text')).toHaveText(guideText(texts, 'next'));
  await expectClear(page, '#step-next');
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).not.toBe('done');
  expect((await screen(page)).steps.id).toBe('paschen');
}

for (const viewport of VIEWPORTS) {
  test(`at ${viewport.width} x ${viewport.height} the guide docks away from every entry control`, async ({ page }) => {
    await walkToEnd(page, viewport);
  });
}
