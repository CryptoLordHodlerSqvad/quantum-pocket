import { test, expect } from './helpers/cards-test.js';
import { assembleHydrogenBench, openChapter4, playFromPrediction } from './helpers/ch04.js';
import { expectStage, screen } from './helpers/game.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectStaticFrame,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

const CONTROLS = 'button, a[href], input, select, [tabindex]:not([tabindex="-1"])';

async function expectFocusAboveBand(page) {
  const band = await page.locator('.chapter-band').boundingBox();
  if (!band || band.height === 0) return;
  const failures = await page.evaluate(
    async (selector) => {
      const chapter = document.querySelector('#chapter');
      const band = document.querySelector('.chapter-band');
      const twoFrames = () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const controls = [...chapter.querySelectorAll(selector)].filter(
        (el) =>
          !el.disabled &&
          el.getClientRects().length > 0 &&
          !el.closest('.chapter-band') &&
          !el.closest('[hidden]'),
      );
      const failures = [];
      for (const el of controls) {
        chapter.scrollTop = 0;
        el.focus();
        await twoFrames();
        const bandTop = band.getBoundingClientRect().top;
        const box = el.getBoundingClientRect();
        const tallAndVisible = box.height >= bandTop - 8 && box.top < bandTop;
        if (box.bottom > bandTop + 1 && !tallAndVisible) {
          failures.push(
            `${el.outerHTML.slice(0, 80)} bottom=${box.bottom} bandTop=${bandTop}`,
          );
        }
      }
      return failures;
    },
    CONTROLS,
  );
  expect(failures).toEqual([]);
}

async function expectInside(page) {
  const outside = await page.evaluate(() => {
    const chapter = document.querySelector('#chapter');
    const edge = chapter.getBoundingClientRect().right;
    const selector = 'button, a, p, h1, h2, h3, span, label, li';
    return [...chapter.querySelectorAll(selector)]
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) => !element.closest('svg, .visually-hidden'))
      .filter((element) => element.getBoundingClientRect().width > 1)
      .filter((element) => element.getBoundingClientRect().right > edge + 1)
      .map((element) => element.outerHTML.slice(0, 80));
  });
  expect(outside).toEqual([]);
}

async function expectLayout(page) {
  await expectNoHorizontalScroll(page);
  await expectInside(page);
  await expectTargetsAtLeast(page, 44);
}

test('chapter 4 reflows at 320 px with text at 200 % and keeps 44 px targets', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 320, height: 640 });
  await openChapter4(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="enthusiast"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');

  await page.tap('.chapter-card[data-hypothesis="bohr"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectLayout(page);

  await assembleHydrogenBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectLayout(page);

  await playFromPrediction(page, 'enthusiast', 'lines');
  await expectStage(page, 'verdict');
  await page.tap('.ch04-line[data-line="5"]');
  await expect.poll(async () => (await screen(page)).drawing).toBe('ladder');
  await expectLayout(page);

  await page.tap('.ch04-line[data-line="5"]');
  await expect.poll(async () => (await screen(page)).drawing).toBe('orbits');
  await expectLayout(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await page.tap('[data-series="paschen"]');
  await expectLayout(page);
  expectNoConsoleErrors(errors);
});

test('chapter 4 keeps the focus above the action band and explore stays still', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await page.setViewportSize({ width: 360, height: 640 });
  await openChapter4(page);
  await setTextScale(page, 2);
  await page.tap('[data-depth="researcher"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="bohr"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFocusAboveBand(page);

  await assembleHydrogenBench(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await playFromPrediction(page, 'researcher', 'lines');
  await expectStage(page, 'verdict');
  await page.tap('.ch04-line[data-line="3"]');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expectFocusAboveBand(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});
