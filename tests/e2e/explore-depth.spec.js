import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { reachExplore } from './helpers/explore.js';
import { screen } from './helpers/game.js';

const KELVIN_OFFSET = 273.15;

async function chooseDepth(page, depth) {
  await page.tap('#depth-label');
  await expect(page.locator('#depth-panel')).toBeVisible();
  await page.tap(`[data-depth="${depth}"]`);
  await expect(page.locator('#depth-panel')).toBeHidden();
}

async function temperature(page) {
  return (await screen(page)).explore.temperature;
}

async function expectValueText(page, kelvin, withCelsius) {
  const [kelvinText, celsiusText] = await page.evaluate((numbers) => {
    const format = new Intl.NumberFormat(document.documentElement.lang);
    return numbers.map((number) => format.format(number));
  }, [kelvin, Math.round(kelvin - KELVIN_OFFSET)]);
  const value = page.locator('#explore-value');
  await expect(value).toContainText(`${kelvinText} K`);
  if (withCelsius) await expect(value).toContainText(`${celsiusText} °C`);
  else await expect(value).not.toContainText('°C');
  expect(await page.locator('#explore-temperature').getAttribute('aria-valuetext')).toBe(
    await value.textContent(),
  );
}

test('explore depth: the explorer steps by 100 K and reads kelvin only', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);

  await expect(page.locator('#explore-temperature')).toHaveAttribute('step', '100');
  await page.tap('#explore-hotter');
  expect(await temperature(page)).toBe(1600);
  await expectValueText(page, 1600, false);
  expectNoConsoleErrors(errors);
});

test('explore depth: enthusiast and researcher step finer and add degrees Celsius', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);

  await chooseDepth(page, 'enthusiast');
  await expect(page.locator('#explore-temperature')).toHaveAttribute('step', '50');
  await page.tap('#explore-hotter');
  expect(await temperature(page)).toBe(1550);
  await expectValueText(page, 1550, true);

  await chooseDepth(page, 'researcher');
  await expect(page.locator('#explore-temperature')).toHaveAttribute('step', '10');
  await page.tap('#explore-colder');
  expect(await temperature(page)).toBe(1540);
  await expectValueText(page, 1540, true);
  expectNoConsoleErrors(errors);
});

test('explore depth: back to the explorer the temperature snaps to its step', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await reachExplore(page);

  await chooseDepth(page, 'researcher');
  await page.tap('#explore-hotter');
  expect(await temperature(page)).toBe(1510);

  await chooseDepth(page, 'explorer');
  expect(await temperature(page)).toBe(1500);
  await expect(page.locator('#explore-temperature')).toHaveValue('1500');
  await expectValueText(page, 1500, false);
  await page.tap('#explore-hotter');
  expect(await temperature(page)).toBe(1600);
  expectNoConsoleErrors(errors);
});
