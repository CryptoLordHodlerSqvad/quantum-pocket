import { test, expect } from './helpers/cards-test.js';
import { expectTargetsAtLeast, setTextScale } from './helpers/page-checks.js';
import { expectNoClippedLabels } from './helpers/layout.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { screen, expectStage } from './helpers/game.js';
import { CHAPTER_IDS, HELD, chapterFile } from './helpers/end-screen.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';

async function openHistory(page, id, depth) {
  const snapshot = {
    stage: 'history',
    hypothesis: HELD[id],
    prediction: chapterFile(id).prediction.choices[0].id,
    tried: [],
    temperature: null,
    challenges: [],
    finished: true,
  };
  const progress = { version: 1, chapter: id, snapshot };
  const settings = { version: 1, depth, sound: false, lang: 'en', motion: null };
  await page.addInitScript(
    ([progressKey, progressValue, settingsKey, settingsValue]) => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem(progressKey, progressValue);
        localStorage.setItem(settingsKey, settingsValue);
      }
    },
    [PROGRESS_KEY, JSON.stringify(progress), SETTINGS_KEY, JSON.stringify(settings)],
  );
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  await page.tap(id === 'ch01' ? '#chapter-entry' : `#chapter-entry-${id}`);
  await expectStage(page, 'explore');
  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  expect((await screen(page)).chapter).toBe(id);
}

const sources = (page) => page.locator('#chapter .chapter-source');

test.describe('explorer history fold', () => {
  test('ch01 folds the rest and every source behind one button', async ({ page }) => {
    await openHistory(page, 'ch01', 'explorer');
    await expect(page.locator('#chapter-your-prediction')).toBeVisible();
    await expect(page.locator('#chapter .chapter-history').first()).toBeVisible();
    await expect(page.locator('#chapter-history-rest')).toBeHidden();
    await expect(sources(page)).toHaveCount(6);
    for (const line of await sources(page).all()) await expect(line).toBeHidden();
    const more = page.locator('#chapter-history-more');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expectNoAxeViolations(page);
    await expectTargetsAtLeast(page, 44);

    await page.tap('#chapter-history-more');
    await expect(page.locator('#chapter-history-rest')).toBeVisible();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    for (const line of await sources(page).all()) await expect(line).toBeVisible();
    await expectNoAxeViolations(page);

    await page.tap('#chapter-history-more');
    await expect(page.locator('#chapter-history-rest')).toBeHidden();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    for (const line of await sources(page).all()) await expect(line).toBeHidden();
  });

  test('ch01 at 320 px and text 200 % has no clipped label and no horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openHistory(page, 'ch01', 'explorer');
    await setTextScale(page, 2);
    await expectNoClippedLabels(page);
    const overflow = await page.evaluate(() => {
      const chapter = document.querySelector('#chapter');
      return { scrollWidth: chapter.scrollWidth, clientWidth: chapter.clientWidth };
    });
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
  });
});

test.describe('researcher keeps every source visible', () => {
  test('ch01 has no fold button and both then items', async ({ page }) => {
    await openHistory(page, 'ch01', 'researcher');
    await expect(page.locator('#chapter-history-more')).toHaveCount(0);
    await expect(page.locator('#chapter .chapter-then .chapter-then-item')).toHaveCount(2);
    for (const line of await sources(page).all()) await expect(line).toBeVisible();
  });
});

for (const id of CHAPTER_IDS) {
  test(`${id} explorer history fits within two screens before any tap`, async ({ page }) => {
    await openHistory(page, id, 'explorer');
    const height = await page.locator('#chapter').evaluate((node) => node.scrollHeight);
    expect(height).toBeLessThanOrEqual(2 * 844);
  });
}
