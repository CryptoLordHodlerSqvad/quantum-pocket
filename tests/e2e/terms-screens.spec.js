import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { waitForGame } from './helpers/journey.js';
import { readTerms } from './helpers/terms.js';
import { expectNoConsoleErrors, expectNoHorizontalScroll, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { readChapter } from './helpers/plate.js';
import { screen, expectStage } from './helpers/game.js';
import { advance } from './helpers/explore.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';

function benchOf(chapter) {
  const bench = {};
  for (const { id, slot } of chapter.instruments) {
    if (!bench[slot]) bench[slot] = id;
  }
  return bench;
}

async function seedChapter(page, lang, snapshot) {
  const settings = { version: 1, depth: 'explorer', sound: false, lang, motion: null };
  await page.addInitScript(
    ([progressKey, progress, settingsKey, value]) => {
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem(progressKey, progress);
        localStorage.setItem(settingsKey, value);
      }
    },
    [
      PROGRESS_KEY,
      JSON.stringify({ version: 1, chapter: 'ch01', snapshot }),
      SETTINGS_KEY,
      JSON.stringify(settings),
    ],
  );
}

function projectLang(testInfo) {
  return testInfo.project.use.locale?.slice(0, 2) ?? 'en';
}

async function openExplorerIntro(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('[data-depth="explorer"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
}

test('a term on a hypothesis card opens inside the card', async ({ page }) => {
  await openExplorerIntro(page);
  const lang = await page.evaluate(() => document.documentElement.lang);
  const terms = readTerms(lang);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  const card = page.locator('.chapter-card[data-hypothesis="wien"]');
  const term = card.locator('button.term[data-term="farInfrared"]');
  await term.tap();
  const termCard = page.locator('#term-card');
  await expect(termCard).toBeVisible();
  await expect(card.locator('#term-card')).toHaveCount(1);
  await expect(termCard.locator('.term-card-text')).toHaveText(terms['term.farInfrared.text']);
  await expect(card.locator('button:not(.term)').first()).toBeVisible();

  await term.tap();
  await expect(termCard).toHaveCount(0);
});

test('a term on the Plate wears the plate', async ({ page }, testInfo) => {
  const errors = trackConsoleErrors(page);
  const chapter = readChapter('ch01');
  await seedChapter(page, projectLang(testInfo), {
    stage: 'explore',
    hypothesis: 'wien',
    prediction: null,
    tried: [],
    temperature: null,
    challenges: [],
    bench: benchOf(chapter),
  });
  await page.goto('./?seed=7');
  await waitForGame(page);
  await advance(page, 0);
  if ((await screen(page)).screen !== 'chapter') await page.tap('#main-action');
  await expectStage(page, 'explore');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'plate');
  await advance(page, 1000);

  await page.locator('#explore-explain button.term[data-term="wavelength"]').tap();
  await expect(page.locator('#term-card')).toBeVisible();
  const colours = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--surface)';
    document.querySelector('#chapter').append(probe);
    const surface = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return { card: getComputedStyle(document.querySelector('#term-card')).backgroundColor, surface };
  });
  expect(colours.card).toBe(colours.surface);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('a term in the notebook closes with Escape and the notebook stays open', async ({ page }, testInfo) => {
  const errors = trackConsoleErrors(page);
  await seedChapter(page, projectLang(testInfo), {
    stage: 'history',
    hypothesis: 'wien',
    prediction: null,
    tried: ['wien'],
    temperature: null,
    challenges: [],
    finished: true,
  });
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  await page.tap('#notebook-open');
  const panel = page.locator('#notebook-panel');
  await expect(panel).toBeVisible();

  const term = page.locator('[role="tabpanel"]:visible button.term[data-term="galvanometer"]');
  const tabs = page.locator('[role="tab"]');
  for (let index = 0; (await term.count()) === 0; index++) {
    await tabs.nth(index).tap();
  }
  await term.tap();
  await expect(panel.locator('#term-card')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.locator('#term-card')).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(term).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  expectNoConsoleErrors(errors);
});

test('an open definition reflows at 320 px with text at 200 %', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openExplorerIntro(page);
  await setTextScale(page, 2);
  await page.locator('#chapter-intro button.term[data-term="blackBody"]').tap();
  const card = page.locator('#term-card');
  await expect(card).toBeVisible();
  await expectNoHorizontalScroll(page);

  const box = await card.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await setTextScale(page, 1);
});
