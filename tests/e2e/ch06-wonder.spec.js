import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { settleStamp } from './helpers/ch04.js';
import { enginePeak, expectedTextInPage, openChapter6, playToVerdict } from './helpers/ch06.js';

const TARGETS = ['graphite', 'aluminium', 'copper', 'silver', 'lead'];

async function angleValues(page, angle) {
  return page.evaluate(async (angle) => {
    const chapter = await (await fetch(new URL('data/chapters/ch06.json', document.baseURI))).json();
    const { shiftAt, shiftedLine, peakOf, points } = await import(
      new URL('src/chapters/ch06.js', document.baseURI).href
    );
    const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
    const lang = document.documentElement.lang;
    return {
      shift: formatTimes(lang, shiftAt(angle), 2),
      line: formatTimes(lang, shiftedLine(chapter, angle), 2),
      peak: formatTimes(lang, peakOf(points(chapter, 7, angle)).x, 1),
    };
  }, angle);
}

async function readoutAt(page, target, angle) {
  return page.evaluate(
    async ({ target, angle }) => {
      const chapter = await (await fetch(new URL('data/chapters/ch06.json', document.baseURI))).json();
      const { readout } = await import(new URL('src/chapters/ch06-explore.js', document.baseURI).href);
      return readout(chapter, target, angle);
    },
    { target, angle },
  );
}

async function reachExplore(page) {
  await openChapter6(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'compton', 'longer');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

test('the Compton verdict turns the detector to 135 and 45 degrees with engine values', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter6(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'compton', 'longer');
  await expect(page.locator('.ch06-angle')).toHaveCount(3);
  await expect(page.locator('[data-angle="90"]')).toHaveAttribute('aria-pressed', 'true');

  for (const angle of [135, 45]) {
    await page.tap(`[data-angle="${angle}"]`);
    await expect.poll(async () => (await screen(page)).angle).toBe(angle);
    expect((await screen(page)).peak).toBe(await enginePeak(page, angle));
    for (const other of [45, 90, 135]) {
      const pressed = String(other === angle);
      await expect(page.locator(`[data-angle="${other}"]`)).toHaveAttribute('aria-pressed', pressed);
    }
    const values = await angleValues(page, angle);
    await expect(page.locator('#ch06-shift')).toHaveText(
      await expectedTextInPage(page, 'ch06.shiftValue', 'explorer', {
        angle,
        shift: values.shift,
        line: values.line,
      }),
    );
    await expect(page.locator('#ch06-angles-live')).toHaveText(
      await expectedTextInPage(page, 'ch06.showing', 'explorer', { angle, peak: values.peak }),
    );
  }

  await settleStamp(page);
  await expectNoAxeViolations(page);
  expectNoConsoleErrors(errors);
});

test('explore: the detector turns, a target changes only the unshifted weight, and the angles unlock the challenges', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  expect((await screen(page)).explore).toMatchObject({ target: 'graphite', angle: 45, challenges: [] });

  for (let step = 0; step < 3; step++) await page.tap('#explore-larger');
  await expect.poll(async () => (await screen(page)).explore.angle).toBe(90);
  await expect.poll(async () => (await screen(page)).explore.challenges).toEqual(['right-angle']);

  await page.tap('[data-target="lead"]');
  await expect.poll(async () => (await screen(page)).explore.challenges).toContain('heavy');

  for (let step = 0; step < 3; step++) await page.tap('#explore-larger');
  await expect.poll(async () => (await screen(page)).explore.angle).toBe(135);
  const fixed = await readoutAt(page, 'graphite', 135);
  for (const target of TARGETS) {
    await page.tap(`[data-target="${target}"]`);
    await expect.poll(async () => (await screen(page)).explore.target).toBe(target);
    const { explore } = await screen(page);
    const expected = await readoutAt(page, target, 135);
    expect(explore.line).toBe(fixed.line);
    expect(explore.shift).toBe(fixed.shift);
    expect(explore.unshifted).toBe(expected.unshifted);
    if (target === 'lead') expect(explore.unshifted).toBeGreaterThan(0.5);
    if (target === 'graphite') expect(explore.unshifted).toBeLessThan(0.5);
  }

  for (let step = 0; step < 3; step++) await page.tap('#explore-larger');
  await expect.poll(async () => (await screen(page)).explore.angle).toBe(180);
  await expect.poll(async () => (await screen(page)).explore.challenges).toContain('double');
  const values = await angleValues(page, 180);
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch06.shiftValue', 'explorer', {
      angle: 180,
      shift: values.shift,
      line: values.line,
    }),
  );
  await expectNoAxeViolations(page);

  const { render } = await screen(page);
  await page.waitForTimeout(1000);
  expect((await screen(page)).render.frame).toBe(render.frame);
  expectNoConsoleErrors(errors);
});
