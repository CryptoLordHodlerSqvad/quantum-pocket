import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, expectStaticFrame, expectTargetsAtLeast, setTextScale, settledFrame, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  CHAPTERS, PLATE_BLACK, expectDataUntouchedByPlate, openExplore,
} from './helpers/plate.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const EXPLORE_BOX_BLACK = 'rgb(5, 5, 6)';
const CH08_VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

async function expectExplorePlate(page) {
  const chapter = page.locator('#chapter');
  await expect(chapter).toHaveAttribute('data-style', 'plate');
  expect(await chapter.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(PLATE_BLACK);
  const box = page.locator('#explore-box');
  if (await box.count() > 0) {
    expect(await box.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(EXPLORE_BOX_BLACK);
  }
  const strip = page.locator('#explore-strip');
  if (await strip.count() > 0) {
    expect(await strip.evaluate((element) => getComputedStyle(element).fontFamily)).toContain('QP Mono');
  }
  await expectDataUntouchedByPlate(page);
}

async function tapChapter8Row(page) {
  const row = page.locator('.ch08-row').first();
  await row.evaluate((element) => element.scrollIntoView({ block: 'start' }));
  const buttons = row.locator('.ch08-steps button');
  const raise = buttons.nth(1);
  if ((await raise.getAttribute('aria-disabled')) === 'true') {
    await raise.tap({ force: true });
    await buttons.nth(0).tap();
  } else {
    await raise.tap();
  }
  await page.waitForTimeout(500);
}

async function expectBoxInView(page) {
  const rect = await page.locator('#explore-box').evaluate((element) => {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return { top, bottom, hit: Boolean(hit && element.contains(hit)), height: window.innerHeight };
  });
  expect(rect.top).toBeGreaterThanOrEqual(0);
  expect(rect.bottom).toBeLessThanOrEqual(rect.height);
  expect(rect.hit).toBe(true);
}

for (const id of CHAPTERS) {
  test(`Explore of ${id} wears the plate`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    await openExplore(page, id);
    await expectExplorePlate(page);
    expectNoConsoleErrors(errors);
  });
}

for (const colorScheme of ['light', 'dark']) {
  for (const id of CHAPTERS) {
    test(`axe is clean on ${id} Explore in ${colorScheme}`, async ({ page }) => {
      test.setTimeout(120000);
      const errors = trackConsoleErrors(page);
      await page.emulateMedia({ colorScheme });
      await openExplore(page, id);
      await expectNoAxeViolations(page);
      expectNoConsoleErrors(errors);
    });
  }
}

for (const id of CHAPTERS) {
  test(`Explore of ${id} reflows at 320 px with 200 % text`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await openExplore(page, id);
    await setTextScale(page, 2);
    const chapter = await page.locator('#chapter').evaluate((element) => ({
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
    expect(chapter.scrollWidth).toBeLessThanOrEqual(chapter.clientWidth);
    await expectTargetsAtLeast(page, 44);
    expectNoConsoleErrors(errors);
  });
}

test('the chart inside the Explore box drops its own glass panel', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  await openExplore(page, 'ch06');
  const chart = page.locator('#explore-box .chart').first();
  expect(await chart.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe('0px');
  expect(await chart.evaluate((element) => getComputedStyle(element).backgroundImage)).toBe('none');
  expectNoConsoleErrors(errors);
});

test('a static Explore scene keeps its frame', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  await openExplore(page, 'ch01');
  await settledFrame(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});

for (const { width, height } of CH08_VIEWPORTS) {
  test(`chapter 8 keeps the cloud in view at ${width}x${height}`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width, height });
    await openExplore(page, 'ch08');
    const rowsBottom = await page.locator('.ch08-row').last().evaluate((element) => element.getBoundingClientRect().bottom);
    const boxTop = await page.locator('#explore-box').evaluate((element) => element.getBoundingClientRect().top);
    expect(rowsBottom).toBeLessThanOrEqual(boxTop);
    await tapChapter8Row(page);
    await expectBoxInView(page);
    expectNoConsoleErrors(errors);
  });
}
