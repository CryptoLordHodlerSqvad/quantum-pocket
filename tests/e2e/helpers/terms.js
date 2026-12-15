import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';

const MIN_TOUCH = 44;

export function shown(text) {
  return text.replaceAll('*', '');
}

export function readTerms(lang) {
  return JSON.parse(readFileSync(new URL(`../../../i18n/terms.${lang}.json`, import.meta.url), 'utf8'));
}

export async function expectTermHitArea(page, term) {
  const hits = await page.locator(`button.term[data-term="${term}"]`).evaluate((el, minTouch) => {
    el.scrollIntoView({ block: 'center' });
    const { left, top, width, height } = el.getBoundingClientRect();
    const cx = left + width / 2;
    const h = Math.max(width, minTouch) / 2 - 2;
    return [
      [cx, top + 2],
      [cx, top + height - 2],
      [cx - h, top + height / 2],
      [cx + h, top + height / 2],
    ].map(([x, y]) => el.ownerDocument.elementFromPoint(x, y)?.closest('button.term') === el);
  }, MIN_TOUCH);
  expect(hits).toEqual([true, true, true, true]);
}
