import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { waitForGame } from './helpers/journey.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

const LONG_LABEL = 'Mettila alla prova adesso';

async function showButton(page, label) {
  await page.evaluate((text) => {
    const button = document.getElementById('main-action');
    button.textContent = text;
    button.hidden = false;
  }, label);
}

async function buttonBox(page) {
  return page.locator('#main-action').boundingBox();
}

test('no horizontal scroll at 320 px with text at 200%', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await setTextScale(page, 2);
  await showButton(page, LONG_LABEL);
  await expectNoHorizontalScroll(page);
  expectNoConsoleErrors(errors);
});

test('no horizontal scroll at 320 px with text at 200%, button hidden', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await setTextScale(page, 2);
  await page.evaluate(() => {
    document.getElementById('main-action').hidden = true;
  });
  await expect(page.locator('#main-action')).toBeHidden();
  await expectNoHorizontalScroll(page);
  expectNoConsoleErrors(errors);
});

test('focused element stays above the main button', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await setTextScale(page, 2);
  await showButton(page, LONG_LABEL);
  await page.evaluate(() => {
    const link = document.createElement('a');
    link.href = '#end';
    link.id = 'last';
    link.textContent = 'end';
    document.getElementById('app').append(link);
  });
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.focus('#last');
  const link = await page.locator('#last').boundingBox();
  const button = await buttonBox(page);
  expect(link.y + link.height).toBeLessThanOrEqual(button.y);
  expectNoConsoleErrors(errors);
});

test('the label fits in the button', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await setTextScale(page, 2);
  await showButton(page, LONG_LABEL);
  const fit = await page
    .locator('#main-action')
    .evaluate((button) => ({
      scrollHeight: button.scrollHeight,
      clientHeight: button.clientHeight,
      scrollWidth: button.scrollWidth,
      clientWidth: button.clientWidth,
    }));
  expect(fit.scrollHeight).toBeLessThanOrEqual(fit.clientHeight);
  expect(fit.scrollWidth).toBeLessThanOrEqual(fit.clientWidth);
  expectNoConsoleErrors(errors);
});

test('the reserve follows the button and shrinks back', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await setTextScale(page, 2);
  await showButton(page, LONG_LABEL);
  const reserve = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--main-action-h').trim(),
    );
  const tall = await buttonBox(page);
  await expect.poll(reserve).toBe(`${Math.ceil(tall.height)}px`);
  await showButton(page, 'OK');
  const short = await buttonBox(page);
  await expect.poll(reserve).toBe(`${Math.ceil(short.height)}px`);
  expect(short.height).toBeLessThan(tall.height);
  expectNoConsoleErrors(errors);
});

test('the shell passes axe and the 44 px rule', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./');
  await waitForGame(page);
  await showButton(page, 'OK');
  await expectNoAxeViolations(page);
  await expectTargetsAtLeast(page);
  expectNoConsoleErrors(errors);
});
