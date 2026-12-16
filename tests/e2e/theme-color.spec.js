import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { expectStage } from './helpers/game.js';
import { openNature } from './helpers/plate.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const SNAPSHOT = { stage: 'hypotheses', hypothesis: null, prediction: null, tried: [], temperature: null, challenges: [] };

async function seedHypotheses(page) {
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem(key, value);
    }
  }, [PROGRESS_KEY, JSON.stringify({ version: 1, chapter: 'ch01', snapshot: SNAPSHOT })]);
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
}

async function themeColor(page) {
  return page.locator('meta[name=theme-color]').getAttribute('content');
}

async function expectMatchesBackground(page) {
  const expected = await page.evaluate(() => {
    const top = document.elementFromPoint(innerWidth / 2, 1);
    const owner = top?.closest('[data-style]') ?? document.documentElement;
    return getComputedStyle(owner).getPropertyValue('--bg').trim();
  });
  await expect.poll(() => themeColor(page)).toBe(expected);
  return expected;
}

for (const colorScheme of ['light', 'dark']) {
  test(`theme-color follows story, lab and plate in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.emulateMedia({ colorScheme });
    await seedHypotheses(page);
    await expectMatchesBackground(page);
    await page.tap('#main-action');
    await expectStage(page, 'hypotheses');
    const story = await expectMatchesBackground(page);

    await page.tap('.chapter-card[data-hypothesis="wien"] button:not(.term)');
    await expectStage(page, 'bench');
    const lab = await expectMatchesBackground(page);
    expect(lab).not.toBe(story);
    expectNoConsoleErrors(errors);
  });

  test(`theme-color on the plate differs from story and lab in ${colorScheme}`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.emulateMedia({ colorScheme });
    await openNature(page, 'ch01');
    const plate = await expectMatchesBackground(page);
    const [story, lab] = await page.evaluate(() => ['story', 'lab'].map((style) => {
      const probe = document.createElement('div');
      probe.dataset.style = style;
      document.body.append(probe);
      const value = getComputedStyle(probe).getPropertyValue('--bg').trim();
      probe.remove();
      return value;
    }));
    expect(plate).not.toBe(story);
    expect(plate).not.toBe(lab);
    expectNoConsoleErrors(errors);
  });
}

test('switching the colour scheme on the hypotheses stage updates theme-color', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await seedHypotheses(page);
  await page.tap('#main-action');
  await expectStage(page, 'hypotheses');
  const light = await expectMatchesBackground(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => themeColor(page)).not.toBe(light);
  await expectMatchesBackground(page);
  expectNoConsoleErrors(errors);
});
