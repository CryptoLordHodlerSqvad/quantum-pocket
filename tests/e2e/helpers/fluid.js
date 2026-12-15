import { test, expect } from '@playwright/test';
import { settleAnimations } from './a11y.js';
import { expectNoHorizontalScroll, expectTargetsAtLeast, setTextScale } from './page-checks.js';

const WIDTHS = [320, 360, 390, 412, 430];
const SCALES = [1, 2];
export const ALL_SIZES = WIDTHS.flatMap((width) => SCALES.map((scale) => [width, scale]));
export const SOME_SIZES = [[320, 2], [360, 1], [430, 1]];

async function expectNoSpilledText(page) {
  const failures = await page.evaluate(() => {
    const HIDDEN = 'svg, [hidden], .visually-hidden, [aria-hidden="true"]';
    const range = document.createRange();
    return [...document.querySelectorAll('body *')].flatMap((element) => {
      if (element.getClientRects().length === 0 || element.closest(HIDDEN)) return [];
      if (getComputedStyle(element).visibility === 'hidden') return [];
      const box = element.getBoundingClientRect();
      if (box.width < 3 || box.height < 3) return [];
      return [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '')
        .filter((node) => {
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          return text.right > box.right + 2 || text.left < box.left - 2 || text.bottom > box.bottom + 2;
        })
        .map(() => element.outerHTML.slice(0, 80));
    });
  });
  expect(failures).toEqual([]);
}

export async function expectFluid(page, sizes = ALL_SIZES) {
  for (const [width, scale] of sizes) {
    await test.step(`${width} px, text ${scale * 100} %`, async () => {
      await page.setViewportSize({ width, height: 700 });
      await setTextScale(page, scale);
      await settleAnimations(page);
      await expectNoHorizontalScroll(page);
      await expectTargetsAtLeast(page, 44);
      await expectNoSpilledText(page);
    });
  }
  await setTextScale(page, 1);
  await page.setViewportSize({ width: 390, height: 700 });
}
