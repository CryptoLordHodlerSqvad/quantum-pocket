import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations, settleAnimations } from './helpers/a11y.js';
import {
  CHAPTERS, PLATE_BLACK, advanceToVerdict, expectDataUntouchedByPlate, openNature,
} from './helpers/plate.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const HOLDS_COLOUR = 'rgb(111, 207, 143)';
const GAP_COLOUR = 'rgb(255, 138, 128)';
const INDICES = [-1, 0];

async function openVerdict(page, id, index) {
  await openNature(page, id, index);
  const ground = await page.locator('#chapter').evaluate((element) => getComputedStyle(element).backgroundColor);
  await advanceToVerdict(page);
  return ground;
}

async function readUi(page) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  return JSON.parse(readFileSync(new URL(`../../i18n/ui.${lang}.json`, import.meta.url), 'utf8'));
}

async function expectVerdictPlate(page, ground) {
  const chapter = page.locator('#chapter');
  await expect(chapter).toHaveAttribute('data-style', 'plate');
  expect(await chapter.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(ground);
  expect(ground).toBe(PLATE_BLACK);
  const stamp = page.locator('.chapter-stamp');
  await expect(stamp).toBeVisible();
  const ui = await readUi(page);
  expect(ui['chapter.holds']).not.toBe(ui['chapter.notHolds']);
  const holds = await stamp.evaluate((element) => element.classList.contains('holds'));
  expect((await stamp.textContent()).trim()).toBe(holds ? ui['chapter.holds'] : ui['chapter.notHolds']);
  const colour = await stamp.evaluate((element) => getComputedStyle(element).color);
  expect(colour).toBe(holds ? HOLDS_COLOUR : GAP_COLOUR);
  await expectDataUntouchedByPlate(page);
}

for (const id of CHAPTERS) {
  for (const index of INDICES) {
    test(`the verdict of ${id} at hypothesis ${index} wears the Plate`, async ({ page }) => {
      test.setTimeout(120000);
      const errors = trackConsoleErrors(page);
      const ground = await openVerdict(page, id, index);
      await expectVerdictPlate(page, ground);
      expectNoConsoleErrors(errors);
    });
  }
}

for (const colorScheme of ['light', 'dark']) {
  for (const id of CHAPTERS) {
    for (const index of INDICES) {
      test(`axe is clean on the ${id} verdict at hypothesis ${index} in ${colorScheme}`, async ({ page }) => {
        test.setTimeout(120000);
        const errors = trackConsoleErrors(page);
        await page.emulateMedia({ colorScheme });
        await openVerdict(page, id, index);
        await expectNoAxeViolations(page);
        expectNoConsoleErrors(errors);
      });
    }
  }
}

for (const id of CHAPTERS) {
  test(`the verdict of ${id} reflows at 320 px with 200 % text`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await openVerdict(page, id, 0);
    await setTextScale(page, 2);
    await settleAnimations(page);
    const chapter = await page.locator('#chapter').evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(chapter.scrollWidth).toBeLessThanOrEqual(chapter.clientWidth);
    await expectTargetsAtLeast(page, 44);
    expectNoConsoleErrors(errors);
  });
}

test('reduced motion stops the verdict stamp', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openVerdict(page, 'ch01', 0);
  const name = await page.locator('.chapter-stamp').evaluate((element) => getComputedStyle(element).animationName);
  expect(name).toBe('none');
  expectNoConsoleErrors(errors);
});

test('the verdict plate is black in the dark theme too', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await openVerdict(page, 'ch01', -1);
  const background = await page.locator('#chapter').evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).toBe(PLATE_BLACK);
  expectNoConsoleErrors(errors);
});
