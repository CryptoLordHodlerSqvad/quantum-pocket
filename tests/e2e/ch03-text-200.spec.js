import { test, expect } from '@playwright/test';
import { advance } from './helpers/explore.js';
import { expectStage } from './helpers/game.js';
import {
  expectInsideChapter,
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { assembleBench, openChapterFromHome } from './helpers/ch03.js';

async function stampLanded(page) {
  await expect
    .poll(() =>
      page
        .locator('#chapter .chapter-stamp')
        .first()
        .evaluate((node) => node.getAnimations().every((animation) => animation.playState === 'finished')),
    )
    .toBe(true);
}

test('chapter 3 stages fit with text at 200% at 320 px', async ({ page }) => {
  test.setTimeout(150000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await openChapterFromHome(page);
  await setTextScale(page, 2);
  await expectStage(page, 'read');
  await expectInsideChapter(page);
  await page.tap('[data-depth="researcher"]');

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectInsideChapter(page);

  await page.tap('.chapter-card[data-hypothesis="thomson"] button');
  await expectStage(page, 'bench');
  await expectInsideChapter(page);

  await assembleBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectInsideChapter(page);

  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await advance(page, 1000);
  await expectInsideChapter(page);

  await advance(page, 60000);
  await expectStage(page, 'verdict');
  await stampLanded(page);
  await expectInsideChapter(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="rutherford"] button');
  await expectStage(page, 'bench');
  await expectInsideChapter(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await advance(page, 60000);
  await expectStage(page, 'verdict');

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expectInsideChapter(page);
  await expectNoHorizontalScroll(page);
  await expectTargetsAtLeast(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectInsideChapter(page);
  await expectNoHorizontalScroll(page);
  await expectTargetsAtLeast(page);

  expectNoConsoleErrors(errors);
});
