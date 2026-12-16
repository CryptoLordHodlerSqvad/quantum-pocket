import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter9, playToVerdict } from './helpers/ch09.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function reachExplore(page) {
  await openChapter9(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'positive', 'positive');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

async function figures(page, setting) {
  return page.evaluate(
    async (setting) => {
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      const { kineticMeV, radiusCm, rangeCm, trackEnd } = await import(
        new URL('src/chapters/ch09-explore.js', document.baseURI).href
      );
      const chapter = await (await fetch(new URL('data/chapters/ch09.json', document.baseURI))).json();
      const lang = document.documentElement.lang;
      const range = rangeCm(setting);
      return {
        radius: formatTimes(lang, radiusCm(setting), 1),
        kinetic: formatTimes(lang, kineticMeV(setting), 2),
        range: range === null ? null : formatTimes(lang, range, 2),
        stops: trackEnd(chapter, setting).stops,
      };
    },
    setting,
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

test('chapter 9 explore follows the engine for a positron and a proton', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  const positron = await figures(page, { particle: 'positron', fieldGauss: 15000, momentum: 22.5 });
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch09.explore.value', 'explorer', {
      radius: positron.radius,
      kinetic: positron.kinetic,
    }),
  );
  await expect(page.locator('#ch09-explore-end')).toHaveText(
    await expectedTextInPage(page, 'ch09.explore.leaves', 'explorer', {}),
  );
  await expect(page.locator('[data-particle="positron"]')).toHaveAttribute('aria-pressed', 'true');

  await page.tap('[data-particle="proton"]');
  await expect.poll(async () => (await screen(page)).explore.particle).toBe('proton');
  const proton = await figures(page, { particle: 'proton', fieldGauss: 15000, momentum: 22.5 });
  expect(proton.stops).toBe(true);
  await expect(page.locator('#ch09-explore-end')).toHaveText(
    await expectedTextInPage(page, 'ch09.explore.stops', 'explorer', { range: proton.range }),
  );
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch09.explore.value', 'explorer', {
      radius: proton.radius,
      kinetic: proton.kinetic,
    }),
  );

  await tapTimes(page, '#explore-momentum-more', 4);
  await expect.poll(async () => (await screen(page)).explore.momentum).toBe(24.5);
  await expect(page.locator('#explore-drawing polyline[data-line="track"]')).toHaveCount(1);
  expectNoConsoleErrors(errors);
});

test('the three chapter 9 challenges are met at their settings', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual([]);

  await setRange(page, '#explore-field', 7500);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual(['half-field']);

  await setRange(page, '#explore-field', 2000);
  await setRange(page, '#explore-momentum', 63);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual(['half-field', 'weak-field']);

  await setRange(page, '#explore-momentum', 62.5);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual(['half-field', 'weak-field']);

  await page.tap('[data-particle="proton"]');
  await setRange(page, '#explore-field', 15000);
  await setRange(page, '#explore-momentum', 63);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual([
    'half-field',
    'weak-field',
    'same-curvature',
  ]);

  for (const id of ['half-field', 'weak-field', 'same-curvature']) {
    await expect(page.locator(`#explore-challenges li[data-challenge="${id}"]`)).toHaveClass(/done/);
  }
  await expect(page.locator('#explore-strip')).toHaveAttribute('data-key', 'explore.challengeDone');
  await expect(page.locator('#explore-strip')).toHaveClass(/done/);

  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
