import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';
import { expectTermHitArea, readTerms } from './helpers/terms.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function openChapter1(page, depth) {
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const lang = await page.evaluate(() => document.documentElement.lang);
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('.depth-card')).toHaveCount(0);
  return readTerms(lang);
}

test('Tell me more on the explorer intro shows marked terms that open their definition', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const terms = await openChapter1(page, 'explorer');

  await page.locator('#chapter-intro ~ .more').tap();
  const detail = page.locator('#chapter-intro + .more-detail');
  await expect(detail).not.toContainText('*');
  const farInfrared = detail.locator('button.term[data-term="farInfrared"]');
  await expect(farInfrared).toBeVisible();
  await expect(detail.locator('button.term[data-term="wavelength"]')).toBeVisible();

  await farInfrared.tap();
  await expect(page.locator('#term-card')).toBeVisible();
  await expect(page.locator('#term-card .term-card-text')).toHaveText(terms['term.farInfrared.text']);
  await expect(farInfrared).toHaveAttribute('aria-expanded', 'true');

  await page.locator('#chapter h1').tap();
  await expect(page.locator('#term-card')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

for (const depth of ['enthusiast', 'researcher']) {
  test(`a marked term in the ${depth} intro opens its definition, passes axe and has a touch area`, async ({
    page,
  }) => {
    const errors = trackConsoleErrors(page);
    const terms = await openChapter1(page, depth);

    const intro = page.locator('#chapter-intro');
    await expect(intro).not.toContainText('*');
    const wavelength = intro.locator('button.term[data-term="wavelength"]');
    await expect(wavelength).toBeVisible();

    await wavelength.tap();
    await expect(page.locator('#term-card .term-card-text')).toHaveText(terms['term.wavelength.text']);

    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await expectNoAxeViolations(page);
    }
    await expectTermHitArea(page, 'wavelength');
    expectNoConsoleErrors(errors);
  });
}

test('the researcher intro marks residual rays and thermopile with their own words', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const terms = await openChapter1(page, 'researcher');
  const intro = page.locator('#chapter-intro');

  for (const id of ['residualRays', 'thermopile']) {
    const term = intro.locator(`button.term[data-term="${id}"]`);
    await expect(term).toBeVisible();
    const forms = terms[`term.${id}.word`].split('|').map((form) => form.toLowerCase());
    expect(forms).toContain((await term.textContent()).toLowerCase());
  }
  expectNoConsoleErrors(errors);
});
