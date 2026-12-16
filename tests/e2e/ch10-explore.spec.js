import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import { expectedTextInPage, openChapter10, playToVerdict } from './helpers/ch10.js';
import { expectNoConsoleErrors, expectStaticFrame, trackConsoleErrors } from './helpers/page-checks.js';

async function reachExplore(page) {
  await openChapter10(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'quantum', 'above');
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

async function readoutInPage(page, a, b) {
  return page.evaluate(
    async ({ a, b }) => {
      const { readout } = await import(new URL('src/chapters/ch10-explore.js', document.baseURI).href);
      const chapter = await (await fetch(new URL('data/chapters/ch10.json', document.baseURI))).json();
      const r = readout(chapter, { a, b });
      return { S: r.S, same: r.same };
    },
    { a, b },
  );
}

async function formatInPage(page, value, decimals) {
  return page.evaluate(
    async ({ value, decimals }) => {
      const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
      return formatTimes(document.documentElement.lang, value, decimals);
    },
    { value, decimals },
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

test('explore: the challenges and S come from the engine, the wall at 2 holds', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch10.explore.s', 'explorer', { s: await formatInPage(page, 0, 2) }),
  );
  const sameAtStart = await readoutInPage(page, 0, 67.5);
  await expect(page.locator('#ch10-same')).toHaveText(
    await expectedTextInPage(page, 'ch10.explore.same', 'explorer', {
      percent: await formatInPage(page, sameAtStart.same * 100, 0),
    }),
  );
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    a: 0,
    b: 67.5,
    challenges: [],
  });

  await tapTimes(page, '#explore-right-less', 3);
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    b: 45,
    left: 0.5,
    right: 0.5,
    challenges: ['one-side'],
  });

  await tapTimes(page, '#explore-right-less', 3);
  const at225 = Number((await readoutInPage(page, 0, 22.5)).S.toFixed(4));
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    b: 22.5,
    S: at225,
    left: 0.5,
    right: 0.5,
    challenges: ['one-side', 'beat-wall', 'maximum'],
  });
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch10.explore.s', 'explorer', {
      s: await formatInPage(page, 2.8284271247461903, 2),
    }),
  );
  await expect(page.locator('.ch10-crack')).toHaveCount(1);

  await tapTimes(page, '#explore-right-less', 3);
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    b: 0,
    left: 0.5,
    right: 0.5,
    challenges: ['same-angle', 'one-side', 'beat-wall', 'maximum'],
  });
  await expect(page.locator('.ch10-crack')).toHaveCount(0);

  await setRange(page, '#explore-left', 90);
  const at90 = Number((await readoutInPage(page, 90, 0)).S.toFixed(4));
  await expect.poll(async () => (await screen(page)).explore).toMatchObject({
    a: 90,
    b: 0,
    S: at90,
    left: 0.5,
    right: 0.5,
  });

  await expectNoAxeViolations(page);
  await expectStaticFrame(page, 1000);
  expectNoConsoleErrors(errors);
});
