import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter7, playToVerdict, settleStamp } from './helpers/ch07.js';
import { expectNoConsoleErrors, expectStaticFrame, trackConsoleErrors } from './helpers/page-checks.js';

const SPACING = 2.15;

async function reachVerdict(page) {
  await openChapter7(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'debroglie', 'moves');
}

async function figures(page, voltage, sigmaNm = 1) {
  return page.evaluate(
    async ({ voltage, sigmaNm }) => {
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      const { highest, peakAngleDeg, readings, wavelengthAngstrom } = await import(
        new URL('src/chapters/ch07-scan.js', document.baseURI).href
      );
      const { spreadDeg } = await import(new URL('src/chapters/ch07-explore.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch07.json', document.baseURI))).json();
      const lang = document.documentElement.lang;
      const angle = peakAngleDeg(chapter, voltage);
      return {
        wavelength: formatTimes(lang, wavelengthAngstrom(voltage), 2),
        angle: angle === null ? null : formatTimes(lang, angle, 1),
        spread: spreadDeg(voltage, sigmaNm),
        spreadText: formatTimes(lang, spreadDeg(voltage, sigmaNm), 2),
        peak: highest(readings(chapter, 7, voltage)).x,
      };
    },
    { voltage, sigmaNm },
  );
}

async function setRange(page, selector, value) {
  await page.evaluate(
    ({ selector, value }) => {
      const range = document.querySelector(selector);
      range.value = String(value);
      range.dispatchEvent(new Event('input', { bubbles: true }));
    },
    { selector, value },
  );
}

async function tapTimes(page, selector, times) {
  for (let i = 0; i < times; i++) await page.tap(selector);
}

test('the moment of wonder moves the peak with the voltage, as de Broglie says', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachVerdict(page);
  await expect(page.locator('.chapter-stamp + #chapter-outcome + #ch07-voltage-box')).toHaveCount(1);
  await expect(page.locator('#ch07-voltage')).toHaveValue('54');
  const at54 = await figures(page, 54);
  await expect(page.locator('#ch07-voltage-value')).toHaveText(
    await expectedTextInPage(page, 'ch07.voltage.value', 'explorer', {
      voltage: 54,
      wavelength: at54.wavelength,
      angle: at54.angle,
    }),
  );

  await page.tap('#ch07-voltage-less');
  await expect.poll(async () => (await screen(page)).wonder).toBe(52);
  expect((await screen(page)).peak).toBe((await figures(page, 52)).peak);

  await setRange(page, '#ch07-voltage', 48);
  await expect.poll(async () => (await screen(page)).wonder).toBe(48);
  const at48 = await figures(page, 48);
  await expect(page.locator('#ch07-voltage-value')).toHaveText(
    await expectedTextInPage(page, 'ch07.voltage.value', 'explorer', {
      voltage: 48,
      wavelength: at48.wavelength,
      angle: at48.angle,
    }),
  );
  await expect(page.locator('#ch07-voltage-live')).toHaveText(
    await expectedTextInPage(page, 'ch07.phase.end', 'explorer', { voltage: 48, peak: at48.peak }),
  );
  const chart = page.locator('svg.chart-collector');
  await expect(chart.locator('.chart-point')).toHaveCount(29);
  await expect(chart.locator('[data-curve="scan-0"]')).toHaveCount(1);

  await setRange(page, '#ch07-voltage', 30);
  const at30 = await figures(page, 30);
  await expect(page.locator('#ch07-voltage-value')).toHaveText(
    await expectedTextInPage(page, 'ch07.voltage.noBeam', 'explorer', {
      voltage: 30,
      wavelength: at30.wavelength,
      spacing: SPACING,
    }),
  );
  await expect(page.locator('#ch07-scans li')).toHaveCount(1);

  await settleStamp(page);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('explore: the slit and the angular spread come from the engine', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachVerdict(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual([]);
  const at54 = await figures(page, 54, 1);
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch07.explore.value', 'explorer', {
      wavelength: at54.wavelength,
      spread: at54.spreadText,
    }),
  );

  await tapTimes(page, '#explore-slit-less', 2);
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    sigmaNm: 0.8,
    challenges: ['one-degree'],
  });

  await tapTimes(page, '#explore-slit-less', 3);
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    sigmaNm: 0.5,
    challenges: ['halve', 'one-degree'],
  });
  const at05 = await figures(page, 54, 0.5);
  expect(Math.abs((await screen(page)).explore.spread - at05.spread)).toBeLessThan(1e-9);

  await tapTimes(page, '#explore-slit-more', 5);
  await expect.poll(async () => (await screen(page)).explore.sigmaNm).toBe(1);

  await setRange(page, '#explore-voltage', 216);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual([
    'halve',
    'one-degree',
    'shorter-wave',
  ]);
  expect((await screen(page)).explore.hits).toBe(300);
  await expectStaticFrame(page, 1000);

  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
