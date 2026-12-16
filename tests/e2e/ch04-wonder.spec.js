import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter4, playToVerdict, settleStamp } from './helpers/ch04.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

async function balmerJumpParams(page) {
  return page.evaluate(async () => {
    const hydrogen = await import(new URL('src/engine/hydrogen.js', document.baseURI).href);
    const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
    const lang = document.documentElement.lang;
    const { HYDROGEN, energyEv, vacuumWavelengthNm } = hydrogen;
    const energy = energyEv(5, HYDROGEN) - energyEv(2, HYDROGEN);
    const nm = vacuumWavelengthNm(5, 2, HYDROGEN);
    return { energy: formatTimes(lang, energy, 2), nm: formatTimes(lang, nm, 1) };
  });
}

test('a line tap shows the level ladder, a second the Bohr orbits, a third the ladder again', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter4(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'bohr', 'lines');

  await expect(page.locator('.ch04-line')).toHaveCount(7);
  await page.tap('.ch04-line[data-line="5"]');
  await expect.poll(async () => (await screen(page)).line).toBe(5);
  expect((await screen(page)).drawing).toBe('ladder');
  await expect(page.locator('.ch04-line[data-line="5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ch04-line[data-line="3"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#ch04-drawing svg')).toBeAttached();

  const { energy, nm } = await balmerJumpParams(page);
  await expect(page.locator('#ch04-jump')).toHaveText(
    await expectedTextInPage(page, 'ch04.jump', 'explorer', { upper: 5, lower: 2, energy, nm }),
  );
  await expect(page.locator('#ch04-lines-live')).toHaveText(
    await expectedTextInPage(page, 'ch04.showing.ladder', 'explorer', { nm }),
  );

  await page.tap('.ch04-line[data-line="5"]');
  await expect.poll(async () => (await screen(page)).drawing).toBe('orbits');
  await page.tap('.ch04-line[data-line="5"]');
  await expect.poll(async () => (await screen(page)).drawing).toBe('ladder');

  await page.tap('.ch04-line[data-line="3"]');
  await expect.poll(async () => (await screen(page)).line).toBe(3);
  expect((await screen(page)).drawing).toBe('ladder');
  await expect(page.locator('.ch04-line[data-line="3"]')).toHaveAttribute('aria-pressed', 'true');
  await settleStamp(page);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('explore walks Balmer to the ultraviolet and the series limit, then Paschen to the infrared', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter4(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'bohr', 'lines');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');

  for (let step = 0; step < 3; step++) await page.tap('#explore-higher');
  await expect.poll(async () => (await screen(page)).explore.upper).toBe(6);
  await expect.poll(async () => (await screen(page)).explore.challenges).toContain('visible');

  await page.tap('#explore-higher');
  await expect.poll(async () => (await screen(page)).explore.region).toBe('ultraviolet');
  await expect.poll(async () => (await screen(page)).explore.challenges).toContain('ultraviolet');

  await page.evaluate(() => {
    const range = document.querySelector('#explore-upper');
    range.value = '18';
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect.poll(async () => (await screen(page)).explore.challenges).toContain('limit');

  await page.tap('[data-series="paschen"]');
  await expect.poll(async () => (await screen(page)).explore.lower).toBe(3);
  await expect.poll(async () => (await screen(page)).explore.region).toBe('infrared');
  await expect(page.locator('#explore-region')).toBeVisible();
  await expect(page.locator('.explore-franck-hertz')).toBeAttached();
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});
