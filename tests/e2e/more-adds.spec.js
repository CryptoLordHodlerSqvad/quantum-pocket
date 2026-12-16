import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { chapterTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, expectInsideChapter, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';
import { shown } from './helpers/terms.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function openExplorerIntro(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const lang = await page.evaluate(() => document.documentElement.lang);
  await page.tap('[data-depth="explorer"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  return chapterTexts(lang);
}

test('"Tell me more" under the intro keeps the text and passes axe in light and dark', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  const texts = await openExplorerIntro(page);
  const more = page.locator('#chapter-intro ~ .more');
  await more.tap();

  await expect(page.locator('#chapter-intro')).toHaveText(shown(texts['ch01.intro'].explorer));
  await expect(page.locator('.more-detail')).toHaveCount(1);
  const detailBox = await page.locator('.more-detail').boundingBox();
  const buttonBox = await more.boundingBox();
  expect(buttonBox.y).toBeGreaterThanOrEqual(detailBox.y + detailBox.height);
  expect(buttonBox.height).toBeGreaterThanOrEqual(44);

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  expectNoConsoleErrors(errors);
});

test('"Tell me more" under the intro fits a 320 px screen at 200% text', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openExplorerIntro(page);
  await setTextScale(page, 2);
  await page.locator('#chapter-intro ~ .more').tap();

  await expect(page.locator('.more-detail')).toHaveCount(1);
  await expectInsideChapter(page);
  expectNoConsoleErrors(errors);
});
