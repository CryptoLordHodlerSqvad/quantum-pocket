import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { CHAPTER_IDS, chapterFile, openEnd, openHome, progressFor, seedProgress, textsOf } from './helpers/end-screen.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const chapterTexts = (lang, id) => JSON.parse(readFileSync(new URL(`../../i18n/${id}.${lang}.json`, import.meta.url), 'utf8'));

test('the story close sits under the stamp with the years of the journey', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, progressFor());
  await openHome(page);
  const texts = await textsOf(page);
  const lang = await page.evaluate(() => document.documentElement.lang);
  const from = String(chapterFile('ch01').year);
  const to = String(chapterFile('ch11').year);
  await openEnd(page);

  const expected = texts['end.closing'].explorer.replace('{from}', from).replace('{to}', to);
  await expect(page.locator('#end-stamp + #end-closing')).toHaveText(expected);
  await expect(page.locator('#end-chapters .end-row-discarded')).toHaveCount(0);
  await expect(page.locator('#end-chapters .end-row-line')).toHaveCount(CHAPTER_IDS.length);
  const firstWonder = chapterTexts(lang, 'ch01')['ch01.wonder'].explorer;
  await expect(page.locator('[data-chapter="ch01"] .end-row-line')).toHaveText(firstWonder);
  expectNoConsoleErrors(errors);
});

test('a chapter with discarded hypotheses shows the plural count, the others none', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const overrides = { ch01: { snapshot: { tried: ['wien', 'rayleighJeans'] } } };
  await seedProgress(page, progressFor({ overrides }));
  await openHome(page);
  const texts = await textsOf(page);
  await openEnd(page);

  const count = await page.evaluate(() => new Intl.NumberFormat(document.documentElement.lang).format(2));
  const expected = texts['end.discarded.other'].replace('{count}', count);
  await expect(page.locator('[data-chapter="ch01"] .end-row-discarded')).toHaveText(expected);
  await expect(page.locator('[data-chapter="ch02"] .end-row-discarded')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});

test('the end screen has no axe violations in light and dark', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedProgress(page, progressFor());
  await openHome(page);
  await openEnd(page);
  await expectNoAxeViolations(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
