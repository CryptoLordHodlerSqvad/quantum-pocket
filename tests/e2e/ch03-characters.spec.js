import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { openChapterFromHome } from './helpers/ch03.js';
import { expectStage, screen } from './helpers/game.js';
import { waitForGame } from './helpers/journey.js';
import {
  expectInsideChapter,
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

async function reachHypotheses(page, depth) {
  await openChapterFromHome(page);
  await page.tap(`[data-depth="${depth}"]`);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
}

async function ensureHypotheses(page) {
  if ((await screen(page)).screen === 'shell') {
    await Promise.all([page.waitForEvent('load'), page.tap('#chapter-entry-ch03')]);
    await waitForGame(page);
    await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  }
  for (let attempt = 0; attempt < 4 && (await screen(page)).stage !== 'hypotheses'; attempt += 1) {
    const before = (await screen(page)).stage;
    if (await page.locator('[data-depth="explorer"]').isVisible()) {
      await page.tap('[data-depth="explorer"]');
    } else {
      await page.tap('#chapter-action');
    }
    await expect
      .poll(async () => {
        const stage = (await screen(page)).stage;
        return stage !== before || stage === 'hypotheses';
      })
      .toBe(true);
  }
  await expectStage(page, 'hypotheses');
}

test('the exchange at the explorer depth', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachHypotheses(page, 'explorer');

  const before = await screen(page);
  expect(before.characters).toEqual({
    screen: 'hypotheses',
    speaker: 'geiger',
    line: 'ch03.characters.line',
    quote: 'ch03.characters.quote',
    answers: ['longer', 'source'],
    answer: null,
    reply: null,
  });

  const placement = await page.evaluate(() => {
    const character = document.querySelector('#character');
    const aid = document.querySelector('#chapter-aid');
    return {
      first: character.parentElement.firstElementChild === character,
      beforeAid: Boolean(character.compareDocumentPosition(aid) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  expect(placement).toEqual({ first: true, beforeAid: true });

  const portrait = page.locator('#character .character-portrait');
  await expect(portrait).toHaveAttribute('role', 'img');
  expect(await portrait.getAttribute('aria-label')).not.toBe('');

  expect(await page.locator('#character-line').evaluate((node) => getComputedStyle(node).borderTopStyle)).toBe('dashed');
  expect(await page.locator('#character-quote').evaluate((node) => getComputedStyle(node).borderTopStyle)).toBe('solid');
  await expect(page.locator('#character-legend')).toBeVisible();

  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);

  await page.tap('#character-answer-source');
  const after = await screen(page);
  expect(after.characters.answer).toBe('source');
  expect(after.characters.reply).toBe('ch03.characters.reply.source');
  await expect(page.locator('#character-reply')).toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('character-reply');
  await expect(page.locator('#character-answers')).toHaveCount(0);
  expect(after.hypothesis).toBe(before.hypothesis);
  expect(after.tried).toEqual(before.tried);
  expect(after.points).toBe(before.points);

  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('the choice survives a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await reachHypotheses(page, 'explorer');

  await page.tap('#character-answer-longer');
  await page.reload();
  await waitForGame(page);
  await ensureHypotheses(page);

  let state = await screen(page);
  expect(state.characters.answer).toBe('longer');
  expect(state.characters.reply).toBe('ch03.characters.reply.longer');
  await expect(page.locator('#character-reply')).toBeVisible();

  await page.tap('#character-change');
  state = await screen(page);
  expect(state.characters.answer).toBeNull();
  await expect(page.locator('#character-answer-longer')).toBeVisible();
  await expect(page.locator('#character-answer-source')).toBeVisible();
  expect(await page.evaluate(() => document.activeElement.id)).toBe('character-answer-longer');

  await page.reload();
  await waitForGame(page);
  await ensureHypotheses(page);
  expect((await screen(page)).characters.answer).toBeNull();

  expectNoConsoleErrors(errors);
});

test('the screen at the researcher depth, dark, reduced motion', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await reachHypotheses(page, 'researcher');

  await expectNoAxeViolations(page);

  const running = await page.evaluate(() => {
    const character = document.querySelector('#character');
    return document
      .getAnimations()
      .filter((animation) => animation.effect?.target && character.contains(animation.effect.target)).length;
  });
  expect(running).toBe(0);

  await page.tap('#character-answer-longer');
  await expect(page.locator('#character-reply')).toBeVisible();
  await expectNoAxeViolations(page);

  expectNoConsoleErrors(errors);
});

test('the screen reflows at 320 px with text at 200 %', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await reachHypotheses(page, 'enthusiast');

  await setTextScale(page, 2);
  await expectInsideChapter(page);
  await expectNoHorizontalScroll(page);

  await page.tap('#character-answer-source');
  await expect(page.locator('#character-reply')).toBeVisible();
  await expectInsideChapter(page);
  await expectNoHorizontalScroll(page);
  await expectTargetsAtLeast(page);

  expectNoConsoleErrors(errors);
});
