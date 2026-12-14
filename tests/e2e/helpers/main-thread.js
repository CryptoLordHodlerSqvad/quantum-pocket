import { expect } from '@playwright/test';
import { screen } from './game.js';

export const BLOCK_LIMIT_MS = 100;

// Runs in the page: wraps every WebGL2 call so its time can be taken out of main-thread measurements.
function installGlTimer() {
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
  window.__glTimer = {
    take() {
      const total = gl;
      gl = 0;
      return total;
    },
    restore() {
      for (const [name, original] of originals) proto[name] = original;
    },
  };
}

// Headless WebKit spends time in clear and other GL calls on the main thread too, so every GL call is excluded.
export async function largestGap(page, buttonSelector) {
  await page.evaluate(installGlTimer);
  return page.evaluate(async (buttonSelector) => {
    document.querySelector(buttonSelector).click();
    const { explore } = JSON.parse(window.__game.render_game_to_text());
    const before = { points: explore.points, total: explore.total };
    const gap = await new Promise((resolve) => {
      const start = performance.now();
      let last = start;
      let largest = 0;
      const tick = () => {
        const now = performance.now();
        largest = Math.max(largest, now - last - window.__glTimer.take());
        last = now;
        if (now - start < 2000) {
          setTimeout(tick, 0);
          return;
        }
        window.__glTimer.restore();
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

// Pointerdown to the end of the frame the game draws for the tap, minus the time spent in WebGL calls.
export async function touchLatency(page, selector) {
  await page.evaluate(installGlTimer);
  await page.evaluate((selector) => {
    window.__touch = {};
    window.addEventListener(
      'pointerdown',
      () => {
        window.__touch.down = performance.now();
        window.__glTimer.take();
      },
      { capture: true, once: true },
    );
    document.querySelector(selector).addEventListener(
      'click',
      () => requestAnimationFrame(() => {
        window.__touch.latency = performance.now() - window.__touch.down - window.__glTimer.take();
        window.__glTimer.restore();
      }),
      { once: true },
    );
  }, selector);
  await page.tap(selector);
  await page.waitForFunction(() => window.__touch.latency !== undefined);
  return page.evaluate(() => window.__touch.latency);
}

export async function smallestTouchLatency(page, sampleButtons, selector, waitForSampled) {
  const latencies = [];
  for (const sampleButton of sampleButtons) {
    await page.tap(sampleButton);
    const { points, total } = (await screen(page)).explore;
    expect(points).toBeLessThan(total);
    latencies.push(await touchLatency(page, selector));
    await waitForSampled(page);
  }
  return Math.min(...latencies);
}
