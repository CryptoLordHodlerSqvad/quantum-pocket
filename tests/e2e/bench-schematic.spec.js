import { test, expect } from '@playwright/test';
import { expectAsked, expectStage, screen } from './helpers/game.js';
import { openChapter11 } from './helpers/ch11.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectStaticFrame,
  expectTargetsAtLeast,
  settledFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { chooseBenchView, reachChapter5Bench, tapSchematicSlot } from './helpers/schematic.js';

const PROGRESS_KEY = 'quantum-pocket.progress';
const SETTINGS_KEY = 'quantum-pocket.settings';

async function placeOvenThroughDrawing(page) {
  await page.tap('[data-instrument="silver-oven"]');
  await tapSchematicSlot(page, 'source');
}

test('chapter 5 opens on the schematic and is assembled to Ready in it', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChapter5Bench(page);
  expect((await screen(page)).bench.view).toBe('schematic');
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'lab');
  await expect(page.locator('#bench-switch-schematic')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#bench-switch-3d')).toHaveAttribute('aria-pressed', 'false');
  for (const id of ['#bench-switch-schematic', '#bench-switch-3d']) {
    expect((await page.locator(id).boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await expect(page.locator('.bench-stage')).toHaveCount(0);
  await expect(page.locator('#app > #scene')).toHaveCount(1);

  const still = await settledFrame(page);
  await expectStaticFrame(page);
  expect((await screen(page)).render.frame).toBe(still);
  await expectNoAxeViolations(page);

  await page.tap('[data-instrument="silver-oven"]');
  let state = await screen(page);
  expect(state.bench.schematic.slots.source).toBe('lit');
  expect(state.bench.schematic.ghost).toBe('silver-oven');
  await expect(page.locator('.schematic-ghost')).not.toHaveCount(0);
  const colours = await page.evaluate(() => {
    const chapter = document.querySelector('#chapter');
    const probe = document.createElement('span');
    probe.style.color = 'var(--mark)';
    chapter.append(probe);
    const expected = getComputedStyle(probe).color;
    probe.remove();
    const lit = document.querySelector('rect[data-schematic-slot="source"].lit');
    return { expected, stroke: getComputedStyle(lit).stroke };
  });
  expect(colours.stroke).toBe(colours.expected);
  await expectNoAxeViolations(page);

  await tapSchematicSlot(page, 'source');
  await page.tap('[data-instrument="knife-edge-magnet"]');
  await tapSchematicSlot(page, 'sample');
  await page.tap('[data-instrument="glass-plate"]');
  await tapSchematicSlot(page, 'detector');

  state = await screen(page);
  expect(state.bench.slots).toEqual({ source: 'silver-oven', sample: 'knife-edge-magnet', detector: 'glass-plate' });
  expect(state.bench.ready).toBe(true);
  expect(state.bench.schematic.parts).toHaveLength(7);
  await expect(page.locator('.schematic-legend li')).toHaveCount(7);

  await page.tap('#chapter-action');
  await expectAsked(page);
  expectNoConsoleErrors(errors);
});

test('switching mid-assembly keeps the same bench', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChapter5Bench(page);
  await placeOvenThroughDrawing(page);
  await page.tap('[data-instrument="knife-edge-magnet"]');
  const before = await screen(page);

  await chooseBenchView(page, '3d');
  let state = await screen(page);
  expect(state.bench.scene.shown).toBe(true);
  expect(state.bench.slots).toEqual(before.bench.slots);
  expect(state.bench.selected).toBe(before.bench.selected);
  await expect(page.locator('.bench-stage #scene')).toHaveCount(1);

  await page.tap('.bench-slot[data-slot="sample"]');
  await chooseBenchView(page, 'schematic');
  state = await screen(page);
  expect(state.bench.scene.shown).toBe(false);
  expect(state.bench.schematic.slots).toEqual({ source: 'mounted', sample: 'mounted', detector: 'empty' });
  expect(state.bench.slots).toEqual({ source: 'silver-oven', sample: 'knife-edge-magnet' });

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), PROGRESS_KEY);
  expect(saved.snapshot.bench).toEqual(state.bench.slots);
  expectNoConsoleErrors(errors);
});

test('a chapter without a schematic shows no switch', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await openChapter11(page);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap('.chapter-card[data-hypothesis="einstein"] button:not(.term)');
  await expectStage(page, 'bench');
  await expect(page.locator('#bench-switch')).toHaveCount(0);
  const state = await screen(page);
  expect(state.bench.view).toBe('3d');
  expect(state.bench.schematic).toBeNull();
  await expect(page.locator('#chapter')).toHaveAttribute('data-style', 'lab');
  expectNoConsoleErrors(errors);
});

test('the choice is remembered after a reload', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChapter5Bench(page);
  await chooseBenchView(page, '3d');
  const settings = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SETTINGS_KEY);
  expect(settings.benchView).toBe('3d');

  await page.reload();
  await page.waitForFunction(() => Boolean(window.__game));
  if ((await screen(page)).stage !== 'bench') await page.tap('#main-action');
  await expectStage(page, 'bench');
  expect((await screen(page)).bench.view).toBe('3d');
  await expect(page.locator('#bench-switch-3d')).toHaveAttribute('aria-pressed', 'true');

  await chooseBenchView(page, 'schematic');
  await settledFrame(page);
  await expectStaticFrame(page);

  await chooseBenchView(page, '3d');
  expect((await screen(page)).bench.scene.shown).toBe(true);
  await settledFrame(page);
  const { render } = await screen(page);
  expect(render.calls).toBeGreaterThanOrEqual(1);
  expect(render.calls).toBeLessThanOrEqual(24);
  expectNoConsoleErrors(errors);
});

test('keyboard alone assembles chapter 5 while the schematic is shown', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);

  await reachChapter5Bench(page);
  const pairs = [
    ['silver-oven', 'source'],
    ['knife-edge-magnet', 'sample'],
    ['glass-plate', 'detector'],
  ];
  for (const [id, slot] of pairs) {
    await page.locator(`[data-instrument="${id}"]`).focus();
    await page.keyboard.press('Enter');
    await page.locator(`.bench-slot[data-slot="${slot}"]`).focus();
    await page.keyboard.press('Enter');
  }
  const state = await screen(page);
  expect(state.bench.ready).toBe(true);
  expect(state.bench.view).toBe('schematic');

  await page.locator('#bench-switch-3d').focus();
  await page.keyboard.press('Space');
  await expect.poll(async () => (await screen(page)).bench.view).toBe('3d');
  expectNoConsoleErrors(errors);
});

test('the schematic reflows at 320 px with text at 200 %', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });

  await reachChapter5Bench(page);
  await setTextScale(page, 2);
  await placeOvenThroughDrawing(page);
  await expectNoHorizontalScroll(page);
  await expectTargetsAtLeast(page, 44);
  const legend = await page.locator('.schematic-legend').evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
  }));
  expect(legend.scroll).toBeLessThanOrEqual(legend.client);
  expectNoConsoleErrors(errors);
});
