import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { assembleBench } from './helpers/bench.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { chapterAction } from './helpers/journey.js';
import {
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  trackConsoleErrors,
} from './helpers/page-checks.js';

function readI18n(file, lang) {
  const url = new URL(`../../i18n/${file}.${lang}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function expectStage(page, stage) {
  await expect.poll(async () => (await screen(page)).stage).toBe(stage);
}

async function expectScreen(page, name) {
  await expect.poll(async () => (await screen(page)).screen).toBe(name);
}

async function motionMode(page) {
  return page.evaluate(() => document.documentElement.dataset.motion);
}

async function currentLang(page) {
  return page.evaluate(() => document.documentElement.lang);
}

async function waitForLang(page, lang) {
  await page.waitForFunction((l) => document.documentElement.lang === l && Boolean(window.__game), lang);
}

async function reloadGame(page) {
  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
}

async function openChapter(page) {
  await page.tap('#chapter-entry');
  await expectScreen(page, 'chapter');
}

async function reachVerdict(page) {
  await page.addInitScript(() => {
    delete window.AudioContext;
    delete window.webkitAudioContext;
  });
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');
  await assembleBench(page);
  await page.tap('[data-choice="line"]');
  await expectStage(page, 'nature');
  await page.evaluate(() => window.__game.advanceTime(20000));
  await expectStage(page, 'verdict');
}

test('changing language in the middle of the chapter keeps the stage', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await openChapter(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="planck"] button');
  await expectStage(page, 'bench');

  const lang = await currentLang(page);
  const other = lang === 'it' ? 'en' : 'it';
  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await expect(page.locator('#depth-panel .settings-section')).toBeVisible();
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await page.tap(`#depth-panel [data-lang="${other}"]`);
  await waitForLang(page, other);
  await expectScreen(page, 'chapter');
  await expectStage(page, 'bench');
  await expect(page.locator('#depth-panel')).toBeHidden();
  await expect(page.locator('#chapter-back')).toHaveText(readI18n('ui', other)['action.back']);
  await expect(page.locator('#chapter h1')).toHaveText(readI18n('ch01', other)['ch01.title']);

  await page.tap('#chapter-back');
  await expectScreen(page, 'shell');
  await reloadGame(page);
  await expectScreen(page, 'shell');
  await expect(page.locator('html')).toHaveAttribute('lang', other);
  await expect(page.locator('#lang-toggle')).toHaveAttribute('lang', lang);
  await expect(page.locator('#chapter-entry')).toContainText(readI18n('ch01', other)['ch01.title']);
  expectNoConsoleErrors(errors);
});

test('changing language from the shell stays on the shell', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await expect(page.locator('#lang-toggle')).toBeVisible();
  const lang = await currentLang(page);
  const other = lang === 'it' ? 'en' : 'it';
  await expect(page.locator('#lang-toggle')).toHaveAttribute('lang', other);

  await page.tap('#lang-toggle');
  await waitForLang(page, other);
  await expectScreen(page, 'shell');
  await expect(page.locator('html')).toHaveAttribute('lang', other);
  await expect(page.locator('#lang-toggle')).toHaveAttribute('lang', lang);
  await expect(page.locator('#main-action')).toHaveText(chapterAction(readI18n('ui', other), 'action.start', 1900));
  expectNoConsoleErrors(errors);
});

test.describe('the switch forces reduced motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the switch forces reduced motion and it persists', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await reachVerdict(page);
    expect(await motionMode(page)).toBeUndefined();
    const stampAnimation = () =>
      page.evaluate(() => getComputedStyle(document.querySelector('.chapter-stamp')).animationName);
    expect(await stampAnimation()).not.toBe('none');

    await page.tap('#depth-label');
    await page.tap('#motion-toggle');
    await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#motion-toggle')).not.toHaveAttribute('aria-disabled');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
    expect(await stampAnimation()).toBe('none');

    await reloadGame(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');

    await openChapter(page);
    await page.tap('#depth-label');
    await page.tap('#motion-toggle');
    await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-checked', 'false');
    expect(await motionMode(page)).toBeUndefined();
    expectNoConsoleErrors(errors);
  });
});

test.describe('reduced motion follows the phone', () => {
  test.use({ reducedMotion: 'reduce' });

  test('reduced motion follows the phone and the switch cannot change it', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('./?seed=7');
    const lang = await currentLang(page);
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');

    await openChapter(page);
    await page.tap('#depth-label');
    const toggle = page.locator('#motion-toggle');
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(toggle).toHaveAttribute('aria-disabled', 'true');
    await expect(toggle).toHaveAttribute('aria-describedby', 'motion-note');
    await expect(page.locator('#motion-note')).toBeVisible();
    await expect(page.locator('#motion-note')).toHaveText(readI18n('ui', lang)['settings.motionSystem']);

    await page.locator('#motion-toggle').tap({ force: true });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
    expectNoConsoleErrors(errors);
  });
});
