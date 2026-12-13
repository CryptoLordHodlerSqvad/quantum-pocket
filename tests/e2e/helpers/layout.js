import { expect } from '@playwright/test';
import { expectNoHorizontalScroll, expectTargetsAtLeast } from './page-checks.js';

export const CONTROLS = 'button, a[href], input, select, [tabindex]:not([tabindex="-1"])';

export async function expectFocusAboveBand(page) {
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

export async function expectInside(page) {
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

export async function expectNoClippedLabels(page) {
  const clipped = await page.evaluate(() => {
    const labelFailures = (button) => {
      const frame = button.getBoundingClientRect();
      const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      const failures = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent.trim();
        if (!text) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getBoundingClientRect();
        if (box.right > frame.right + 1 || box.left < frame.left - 1) {
          failures.push(
            `${button.outerHTML.slice(0, 80)} text="${text}" right=${box.right} buttonRight=${frame.right}`,
          );
        }
      }
      return failures;
    };
    return [...document.querySelectorAll('#chapter button')]
      .filter((button) => button.getClientRects().length > 0)
      .filter((button) => !button.closest('[hidden]'))
      .filter((button) => !button.closest('.chapter-band'))
      .flatMap(labelFailures);
  });
  expect(clipped).toEqual([]);
}

export async function expectLayout(page) {
  await expectNoHorizontalScroll(page);
  await expectInside(page);
  await expectNoClippedLabels(page);
  await expectTargetsAtLeast(page, 44);
}
