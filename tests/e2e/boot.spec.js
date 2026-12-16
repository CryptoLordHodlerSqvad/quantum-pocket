import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { expectNoAxeViolations } from './helpers/a11y.js';

test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

async function holdModules(page) {
  let release;
  const released = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(/\/src\/.*\.js$/, async (route) => {
    await released;
    await route.continue();
  });
  return () => release();
}

async function openHeld(page) {
  await page.goto('./?seed=7', { waitUntil: 'commit' });
}

async function boxOf(locator) {
  return locator.evaluate((element) => {
    const { x, y } = element.getBoundingClientRect();
    return { x, y };
  });
}

async function stepStyles(page) {
  return page.locator('#boot .boot-steps span').evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      return { animationName: style.animationName, opacity: style.opacity };
    }),
  );
}

test('the loading state shows before the game runs and goes away after', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const release = await holdModules(page);
  await openHeld(page);

  await expect(page.locator('#boot-title')).toHaveText('quantum-pocket');
  await expect(page.locator('#boot .boot-steps')).toBeVisible();
  await expect(page.locator('#boot [role="progressbar"]')).toHaveAttribute('aria-labelledby', 'boot-title');
  const animationName = await page.locator('#boot .boot-steps span').first().evaluate(
    (element) => getComputedStyle(element).animationName,
  );
  expect(animationName).toBe('boot-step');
  await expectNoAxeViolations(page);
  const titleBefore = await boxOf(page.locator('#boot-title'));

  release();
  await expect(page.locator('#chapter-entry')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#boot')).toHaveCount(0);
  const titleAfter = await boxOf(page.locator('.home-title'));
  expect(Math.abs(titleAfter.x - titleBefore.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(titleAfter.y - titleBefore.y)).toBeLessThanOrEqual(1);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('the font faces are declared once the game runs', async ({ page }) => {
  const release = await holdModules(page);
  await openHeld(page);
  await expect(page.locator('#font-faces')).toHaveCount(1);

  release();
  await expect(page.locator('#chapter-entry')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#font-faces')).toHaveCount(0);
  const families = await page.evaluate(() => [...document.fonts].map((face) => face.family));
  expect(families.some((family) => family.includes('Newsreader'))).toBe(true);
});

test('with reduced motion the indicator does not animate and leaves at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const release = await holdModules(page);
  await openHeld(page);

  await expect(page.locator('#boot .boot-steps')).toBeVisible();
  const steps = await stepStyles(page);
  expect(steps).toHaveLength(3);
  for (const step of steps) {
    expect(step.animationName).toBe('none');
    expect(step.opacity).toBe('1');
  }

  release();
  await expect(page.locator('#chapter-entry')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('#boot')).toHaveCount(0);
});
