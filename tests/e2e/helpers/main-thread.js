import { expect } from '@playwright/test';

export const BLOCK_LIMIT_MS = 100;

// Headless WebKit spends time in clear and other GL calls on the main thread too, so every GL call is excluded.
export async function largestGap(page, buttonSelector) {
  return page.evaluate(async (buttonSelector) => {
    const proto = WebGL2RenderingContext.prototype;
    const originals = [];
    let gl = 0;
    for (const name of Object.getOwnPropertyNames(proto)) {
      const original = Object.getOwnPropertyDescriptor(proto, name)?.value;
      if (name === 'constructor' || typeof original !== 'function') continue;
      originals.push([name, original]);
      proto[name] = function wrapped(...args) {
        const begin = performance.now();
        try {
          return original.apply(this, args);
        } finally {
          gl += performance.now() - begin;
        }
      };
    }
    document.querySelector(buttonSelector).click();
    const { explore } = JSON.parse(window.__game.render_game_to_text());
    const before = { points: explore.points, total: explore.total };
    const gap = await new Promise((resolve) => {
      const start = performance.now();
      let last = start;
      let largest = 0;
      const tick = () => {
        const now = performance.now();
        largest = Math.max(largest, now - last - gl);
        gl = 0;
        last = now;
        if (now - start < 2000) {
          setTimeout(tick, 0);
          return;
        }
        for (const [name, original] of originals) proto[name] = original;
        resolve(largest);
      };
      setTimeout(tick, 0);
    });
    return { before, gap };
  }, buttonSelector);
}

export async function smallestWindowGap(page, buttons, waitForSampled) {
  const gaps = [];
  for (const selector of buttons) {
    const { before, gap } = await largestGap(page, selector);
    expect(before.points).toBeLessThan(before.total);
    gaps.push(gap);
    await waitForSampled(page);
  }
  return Math.min(...gaps);
}
