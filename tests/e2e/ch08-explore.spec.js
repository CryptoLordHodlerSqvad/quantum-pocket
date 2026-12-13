import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectedTextInPage, openChapter8, playToVerdict } from './helpers/ch08.js';
import { advance } from './helpers/explore.js';
import { expectStage, screen } from './helpers/game.js';
import { expectNoConsoleErrors, expectStaticFrame, trackConsoleErrors } from './helpers/page-checks.js';

const golden = JSON.parse(readFileSync(new URL('../physics/golden.json', import.meta.url), 'utf8'));
const SAMPLE_TIMEOUT = 60000;

async function reachVerdict(page) {
  await openChapter8(page);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await playToVerdict(page, 'explorer', 'dots', 'dots');
}

async function reachExplore(page) {
  await reachVerdict(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
}

async function waitForSampled(page, timeout = SAMPLE_TIMEOUT) {
  await expect
    .poll(async () => {
      const { points, total } = (await screen(page)).explore;
      return points === total;
    }, { timeout })
    .toBe(true);
  return (await screen(page)).explore;
}

async function shellParams(page, shells) {
  return page.evaluate(async (shells) => {
    const { formatList } = await import(new URL('src/i18n/format.js', document.baseURI).href);
    const { formatTimes } = await import(new URL('src/ui/predict-axis.js', document.baseURI).href);
    const lang = document.documentElement.lang;
    const radii = formatList(lang, shells.map((radius) => formatTimes(lang, radius, 0)));
    return { name: '2s', count: shells.length, radii };
  }, shells);
}

test('the empty shell: 2s with one node sphere, sampled from 233333 atoms', async ({ page }) => {
  test.setTimeout(240000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  await advance(page, 1000);
  let { explore } = await screen(page);
  expect(explore.challenges).toEqual([]);
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch08.explore.noShell', 'explorer', { name: '1s' }),
  );

  await page.tap('#explore-n-more');
  explore = (await screen(page)).explore;
  expect(explore.n).toBe(2);
  expect(explore.challenges).toEqual(['empty-shell']);
  expect(explore.shells).toHaveLength(1);
  const node = golden.hydrogen.node_2s_reduced_mass;
  expect(Math.abs(explore.shells[0] - node.value)).toBeLessThanOrEqual(node.tolerance.absolute);
  expect(explore.total).toBe(233333);

  explore = await waitForSampled(page);
  const p = golden.hydrogen.inside_node_2s.value;
  const sigma = Math.sqrt((p * (1 - p)) / explore.points);
  expect(Math.abs(explore.inside - p)).toBeLessThanOrEqual(golden.thresholds.sigma_limit.value * sigma);
  expect(explore.near).toBeLessThanOrEqual(2);
  await expect(page.locator('#explore-value')).toHaveText(
    await expectedTextInPage(page, 'ch08.explore.shells', 'explorer', await shellParams(page, explore.shells)),
  );

  await page.tap('#explore-slice');
  await expect(page.locator('#explore-slice')).toHaveAttribute('aria-pressed', 'true');
  explore = (await screen(page)).explore;
  expect(explore.slice).toBe(true);
  expect(explore.cloud.scene.slice).toBe(0.2);
  await expect(page.locator('#ch08-slice-note')).toBeVisible();
  await expect(page.locator('#ch08-slice-note')).toHaveText(
    await expectedTextInPage(page, 'ch08.explore.sliceNote', 'explorer', { half: 11 }),
  );

  const orientation = explore.cloud.scene.orientation;
  await page.tap('#explore-turn-right');
  await expect
    .poll(async () => (await screen(page)).explore.cloud.scene.orientation)
    .not.toEqual(orientation);

  await page.tap('#explore-n-more');
  expect((await screen(page)).explore.challenges).toContain('two-nodes');
  await page.tap('#explore-l-more');
  expect((await screen(page)).explore.challenges).toContain('not-round');

  await waitForSampled(page);
  await expectNoAxeViolations(page);
  await expectStaticFrame(page);
  expectNoConsoleErrors(errors);
});

test('touch answers within 100 ms while the cloud is being sampled', async ({ page }) => {
  test.setTimeout(240000);
  const errors = trackConsoleErrors(page);

  await reachExplore(page);
  await page.tap('#explore-n-more');
  await page.tap('#explore-n-more');
  await waitForSampled(page);

  const { before, gap } = await page.evaluate(async () => {
    // Headless WebKit rasterizes WebGL in software on the main thread: the gap counts the game's own work.
    const proto = WebGL2RenderingContext.prototype;
    const draw = proto.drawArrays;
    let drawing = 0;
    proto.drawArrays = function drawArrays(...args) { const begin = performance.now(); draw.apply(this, args); drawing += performance.now() - begin; };
    document.querySelector('#explore-n-more').click();
    const { explore } = JSON.parse(window.__game.render_game_to_text());
    const before = { points: explore.points, total: explore.total };
    const gap = await new Promise((resolve) => {
      const start = performance.now();
      let last = start;
      let largest = 0;
      const tick = () => {
        const now = performance.now();
        largest = Math.max(largest, now - last - drawing);
        drawing = 0;
        last = now;
        if (now - start < 2000) setTimeout(tick, 0);
        else { proto.drawArrays = draw; resolve(largest); }
      };
      setTimeout(tick, 0);
    });
    return { before, gap };
  });
  expect(before.points).toBeLessThan(400000);
  expect(gap).toBeLessThan(100);
  expect((await waitForSampled(page)).points).toBe(400000);

  await page.tap('#explore-n-less');
  await page.evaluate(() => {
    const slice = document.querySelector('#explore-slice');
    slice.addEventListener('pointerdown', () => { window.__downAt = performance.now(); }, { once: true });
    slice.addEventListener(
      'click',
      () => requestAnimationFrame(() => { window.__latency = performance.now() - window.__downAt; }),
      { once: true },
    );
  });
  await page.tap('#explore-slice');
  await page.waitForFunction(() => window.__latency !== undefined);
  expect(await page.evaluate(() => window.__latency)).toBeLessThan(100);
  await expect(page.locator('#explore-slice')).toHaveAttribute('aria-pressed', 'true');
  expectNoConsoleErrors(errors);
});

test('leaving explore frees the cloud', async ({ page }) => {
  test.setTimeout(240000);
  const errors = trackConsoleErrors(page);

  await reachVerdict(page);
  const atVerdict = (await screen(page)).render.geometries;
  await page.tap('#chapter-action');
  await expectStage(page, 'explore');
  await expect.poll(async () => (await screen(page)).render.geometries).toBeGreaterThan(atVerdict);

  await page.tap('#chapter-action');
  await expectStage(page, 'history');
  await expect.poll(async () => (await screen(page)).render.geometries).toBe(atVerdict);
  await expect(page.locator('#app > #scene')).toHaveCount(1);
  await expect(page.locator('.explore-stage #scene')).toHaveCount(0);
  expectNoConsoleErrors(errors);
});
