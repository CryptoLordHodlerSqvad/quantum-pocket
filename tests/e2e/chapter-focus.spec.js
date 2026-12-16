import { test, expect } from './helpers/cards-test.js';
import { assembleBench } from './helpers/bench.js';
import { advance } from './helpers/explore.js';
import { predict, waitForGame } from './helpers/journey.js';
import {
  expectNoConsoleErrors,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { expectStage } from './helpers/game.js';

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

test('focus stays above the action band on every chapter stage', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  await page.goto('./?seed=7');
  await waitForGame(page);
  await page.setViewportSize({ width: 360, height: 640 });
  await setTextScale(page, 2);

  await page.tap('#chapter-entry');
  await expectStage(page, 'read');
  await expectFocusAboveBand(page);

  await page.tap('[data-depth="researcher"]');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await expectFocusAboveBand(page);

  await page.tap('.chapter-card[data-hypothesis="planck"] button:not(.term)');
  await expectStage(page, 'bench');
  await expectFocusAboveBand(page);

  await assembleBench(page);
  await expectStage(page, 'predict');
  await expectFocusAboveBand(page);

  await predict(page, 'researcher', 'line');
  await expectStage(page, 'nature');
  await advance(page, 20000);
  await expectStage(page, 'verdict');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expectFocusAboveBand(page);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expectFocusAboveBand(page);
  expectNoConsoleErrors(errors);
});
