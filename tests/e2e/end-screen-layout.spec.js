import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoHorizontalScroll, expectTargetsAtLeast, setTextScale } from './helpers/page-checks.js';
import { openEnd, openHome, progressFor, seedProgress } from './helpers/end-screen.js';

test.describe('reduced motion and dark colours', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the stamp does not animate and the screen is accessible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    await seedProgress(page, progressFor());
    await openHome(page);
    await openEnd(page);

    const animationName = await page.locator('#end-stamp').evaluate((node) => getComputedStyle(node).animationName);
    expect(animationName).toBe('none');
    await expectNoAxeViolations(page);
    await expectTargetsAtLeast(page, 44);
  });
});

test.describe('320 px with text at 200 %', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('the screen does not scroll sideways and the back button stays a target', async ({ page }) => {
    await seedProgress(page, progressFor());
    await openHome(page);
    await setTextScale(page, 2);
    await openEnd(page);

    await expectNoHorizontalScroll(page);
    const back = page.locator('#end-back');
    await back.scrollIntoViewIfNeeded();
    const box = await back.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
});
