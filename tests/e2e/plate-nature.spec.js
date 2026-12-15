import { test, expect } from '@playwright/test';
import { expectNoConsoleErrors, expectTargetsAtLeast, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { screen, expectStage } from './helpers/game.js';
import { advance } from './helpers/explore.js';
import {
  CHAPTERS, PLATE_BLACK, expectDataUntouchedByPlate, openNature,
} from './helpers/plate.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const GHOST_STROKE = 'rgb(185, 179, 166)';

async function expectPlate(page) {
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'plate');
  const background = await page.locator('#chapter').evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).toBe(PLATE_BLACK);
  const count = page.locator('#chapter-count');
  await expect(count).toBeVisible();
  const family = await count.evaluate((element) => getComputedStyle(element).fontFamily);
  expect(family).toContain('QP Mono');
  const figures = await count.evaluate((element) => getComputedStyle(element).fontVariantNumeric);
  expect(figures).toContain('tabular-nums');
}

async function advanceToVerdict(page) {
  for (let step = 0; step < 600 && (await screen(page)).stage === 'nature'; step++) {
    await advance(page, 200);
  }
  await expectStage(page, 'verdict');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'plate');
}

for (const id of CHAPTERS) {
  test(`Nature answers of ${id} wears the Plate`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    await openNature(page, id);
    await expectPlate(page);
    await expectDataUntouchedByPlate(page);
    await advanceToVerdict(page);
    expectNoConsoleErrors(errors);
  });
}

test('the plate is black in the dark theme too', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await openNature(page, 'ch01');
  const background = await page.locator('#chapter').evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(background).toBe(PLATE_BLACK);
  expectNoConsoleErrors(errors);
});

test('the prediction ghost stays readable on black', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openNature(page, 'ch01');
  const strokes = await page.locator('.curve-ghost').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).stroke),
  );
  expect(strokes.length).toBeGreaterThan(0);
  for (const stroke of strokes) expect(stroke).toBe(GHOST_STROKE);
  expectNoConsoleErrors(errors);
});

for (const colorScheme of ['light', 'dark']) {
  for (const id of CHAPTERS) {
    test(`axe is clean on ${id} Nature answers in ${colorScheme}`, async ({ page }) => {
      const errors = trackConsoleErrors(page);
      await page.emulateMedia({ colorScheme });
      await openNature(page, id);
      await expectNoAxeViolations(page);
      expectNoConsoleErrors(errors);
    });
  }
}

for (const id of CHAPTERS) {
  test(`Nature answers of ${id} reflow at 320 px with 200 % text`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await openNature(page, id);
    await setTextScale(page, 2);
    const chapter = await page.locator('#chapter').evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(chapter.scrollWidth).toBeLessThanOrEqual(chapter.clientWidth);
    const box = await page.locator('#chapter-count').boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await expectTargetsAtLeast(page, 44);
    expectNoConsoleErrors(errors);
  });
}

test('reduced motion stops the count digits on Nature answers', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openNature(page, 'ch01');
  const names = await page.locator('#chapter-count .count-digit').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).animationName),
  );
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) expect(name).toBe('none');
  expectNoConsoleErrors(errors);
});
