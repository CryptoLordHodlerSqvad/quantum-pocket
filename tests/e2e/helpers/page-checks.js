import { expect } from '@playwright/test';

const TARGET_SELECTOR = 'button, a[href], input, select, [role="button"]';

export function trackConsoleErrors(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

export function expectNoConsoleErrors(errors) {
  expect(errors).toEqual([]);
}

// WebKit reports this when the test resizes faster than a frame: #453, #546
const RESIZE_OBSERVER_DEFERRAL = 'ResizeObserver loop completed with undelivered notifications.';

export function expectNoErrorsBesideOneDeferral(errors) {
  expect(errors.filter((text) => text === RESIZE_OBSERVER_DEFERRAL).length).toBeLessThanOrEqual(1);
  expectNoConsoleErrors(errors.filter((text) => text !== RESIZE_OBSERVER_DEFERRAL));
}

export async function expectTargetsAtLeast(page, min = 44) {
  const targets = await page.locator(TARGET_SELECTOR).evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) => element.getAttribute('aria-hidden') !== 'true')
      .filter((element) => !element.matches('.term'))
      .map((element) => {
        const { width, height } = element.getBoundingClientRect();
        return { html: element.outerHTML.slice(0, 80), width, height };
      }),
  );
  const small = targets.filter(({ width, height }) => width < min || height < min);
  expect(small.map(({ html }) => html)).toEqual([]);
}

export async function expectNoHorizontalScroll(page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
}

export async function expectActionInReach(page, selector = '#chapter-action') {
  const reach = await page.evaluate((target) => {
    const element = document.querySelector(target);
    element.scrollIntoView({ block: 'nearest' });
    const { top, bottom, left, right } = element.getBoundingClientRect();
    const atPoint = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return { top, bottom, height: window.innerHeight, hit: element.contains(atPoint) };
  }, selector);
  expect(reach.top).toBeGreaterThanOrEqual(0);
  expect(reach.bottom).toBeLessThanOrEqual(reach.height);
  expect(reach.hit).toBe(true);
}

export async function setTextScale(page, factor) {
  await page.evaluate((percent) => {
    document.documentElement.style.fontSize = percent;
  }, `${factor * 100}%`);
}

export async function expectInsideChapter(page) {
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

async function readFrame(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()).render.frame);
}

export async function expectStaticFrame(page, ms = 1000) {
  const before = await readFrame(page);
  await page.waitForTimeout(ms);
  expect(await readFrame(page)).toBe(before);
}

export async function settledFrame(page, rounds = 30) {
  let previous = await readFrame(page);
  for (let round = 0; round < rounds; round++) {
    await page.waitForTimeout(300);
    await page.evaluate(() => new Promise((resolve) => {
      let left = 3;
      const next = () => {
        left -= 1;
        if (left === 0) resolve();
        else requestAnimationFrame(next);
      };
      requestAnimationFrame(next);
    }));
    const next = await readFrame(page);
    if (next === previous) return next;
    previous = next;
  }
  throw new Error(`frame still moving after ${rounds} rounds`);
}
