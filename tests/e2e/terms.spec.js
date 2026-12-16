import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { chapterTexts, waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';
import { expectTermHitArea, readTerms, shown } from './helpers/terms.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function openExplorerIntro(page) {
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const lang = await page.evaluate(() => document.documentElement.lang);
  await page.tap('[data-depth="explorer"]');
  await expect(page.locator('.depth-card')).toHaveCount(0);
  return { terms: readTerms(lang), texts: chapterTexts(lang) };
}

test('a term in the introduction opens its definition on tap', async ({ page }) => {
  const { terms } = await openExplorerIntro(page);
  const intro = page.locator('#chapter-intro');
  await expect(intro).not.toContainText('*');
  const term = intro.locator('button.term[data-term="blackBody"]');
  await expect(term).toHaveText(terms['term.blackBody.word'].split('|')[0]);

  await term.tap();
  const card = page.locator('#term-card');
  await expect(card).toBeVisible();
  await expect(page.locator('#chapter-intro + #term-card')).toBeVisible();
  await expect(card.locator('.term-card-text')).toHaveText(terms['term.blackBody.text']);
  await expect(term).toHaveAttribute('aria-expanded', 'true');
  const cardBox = await card.boundingBox();
  const actionBox = await page.locator('#chapter-action').boundingBox();
  expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(actionBox.y);

  await page.locator('#chapter h1').tap();
  await expect(card).toHaveCount(0);
  await expect(term).toHaveAttribute('aria-expanded', 'false');
});

test('the keyboard opens and closes a definition and focus returns to the term', async ({ page }) => {
  await openExplorerIntro(page);
  const term = page.locator('#chapter-intro button.term[data-term="blackBody"]');
  const card = page.locator('#term-card');

  await term.focus();
  await page.keyboard.press('Enter');
  await expect(card).toBeVisible();
  await expect(term).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(term).toBeFocused();

  await page.keyboard.press('Space');
  await expect(card).toBeVisible();

  await page.locator('.term-card-close').focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveCount(0);
  await expect(term).toBeFocused();
});

test("a term's touch area is at least 44 px wide and stays on its line", async ({ page }) => {
  await openExplorerIntro(page);
  await expectTermHitArea(page, 'blackBody');
});

test('Tell me more with a card open leaves no card behind', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const { texts } = await openExplorerIntro(page);
  await page.locator('#chapter-intro button.term[data-term="blackBody"]').tap();
  await expect(page.locator('#term-card')).toBeVisible();

  await page.locator('#chapter-intro ~ .more').first().tap();
  await expect(page.locator('#chapter-intro + .more-detail')).toHaveText(shown(texts['ch01.intro'].enthusiast));
  await expect(page.locator('#term-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('an open definition passes axe in light and dark', async ({ page }) => {
  await openExplorerIntro(page);
  const term = page.locator('#chapter-intro button.term[data-term="blackBody"]');
  const card = page.locator('#term-card');

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    if ((await card.count()) === 0) await term.tap();
    await expect(card).toBeVisible();
    await expectNoAxeViolations(page);
  }
});
