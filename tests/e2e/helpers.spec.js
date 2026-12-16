import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  trackConsoleErrors,
  expectNoConsoleErrors,
  expectTargetsAtLeast,
  expectNoHorizontalScroll,
  setTextScale,
  expectStaticFrame,
  settledFrame,
} from './helpers/page-checks.js';

test.describe('helpers pass on a clean page', () => {
  test('every helper passes on good.html', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('tests/e2e/fixtures/good.html');
    await expectNoAxeViolations(page);
    await expectTargetsAtLeast(page);
    await expectNoHorizontalScroll(page);
    expectNoConsoleErrors(errors);
    await expectStaticFrame(page);
  });

  test('no horizontal scroll at 320 px and 200% text on good.html', async ({ page }) => {
    await page.goto('tests/e2e/fixtures/good.html');
    await page.setViewportSize({ width: 320, height: 640 });
    await expectNoHorizontalScroll(page);
    await setTextScale(page, 2);
    await expectNoHorizontalScroll(page);
  });
});

test.describe('helpers fail on a broken page', () => {
  test('axe reports violations on bad.html', async ({ page }) => {
    await page.goto('tests/e2e/fixtures/bad.html');
    await expect(expectNoAxeViolations(page)).rejects.toThrow();
  });

  test('small targets are reported on bad.html', async ({ page }) => {
    await page.goto('tests/e2e/fixtures/bad.html');
    await expect(expectTargetsAtLeast(page)).rejects.toThrow();
  });

  test('horizontal scroll is reported on bad.html', async ({ page }) => {
    await page.goto('tests/e2e/fixtures/bad.html');
    await expect(expectNoHorizontalScroll(page)).rejects.toThrow();
  });

  test('console errors are reported on bad.html', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('tests/e2e/fixtures/bad.html');
    expect(() => expectNoConsoleErrors(errors)).toThrow();
  });

  test('a moving frame is reported on bad.html', async ({ page }) => {
    await page.goto('tests/e2e/fixtures/bad.html');
    await expect(expectStaticFrame(page)).rejects.toThrow();
  });

  test('a frame that never settles is reported on bad.html', async ({ page }) => {
    await page.goto('tests/e2e/fixtures/bad.html');
    await expect(settledFrame(page, 3)).rejects.toThrow('frame still moving after 3 rounds');
  });
});
