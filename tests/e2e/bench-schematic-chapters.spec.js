import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { assembleReady, CHAPTER_IDS, openChapterBench, RIGHT_BENCH } from './helpers/chapter-bench.js';
import { screen } from './helpers/game.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  settledFrame,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';
import { chooseBenchView } from './helpers/schematic.js';

const PROGRESS_KEY = 'quantum-pocket.progress';
const partCount = (id) => RIGHT_BENCH[id].reduce((total, item) => total + item.parts.length, 0);

for (const id of CHAPTER_IDS) {
  test(`${id} is assembled to Ready in the schematic only`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapterBench(page, id);
    expect((await screen(page)).bench.view).toBe('schematic');
    await expect(page.locator('#bench-switch-schematic')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.bench-stage')).toHaveCount(0);
    await expectNoAxeViolations(page);

    const [first] = RIGHT_BENCH[id];
    await page.tap(`[data-instrument="${first.id}"]`);
    const picked = await screen(page);
    expect(picked.bench.schematic.slots[first.slot]).toBe('lit');
    expect(picked.bench.schematic.ghost).toBe(first.id);
    await expectNoAxeViolations(page);

    await assembleReady(page, id, true);
    expectNoConsoleErrors(errors);
  });

  test(`${id} saves the same bench in both views`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);

    await openChapterBench(page, id);
    await assembleReady(page, id);
    const assembled = await screen(page);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), PROGRESS_KEY);
    expect(saved.snapshot.bench).toEqual(assembled.bench.slots);

    await chooseBenchView(page, '3d');
    const scene = await screen(page);
    expect(scene.bench.scene.shown).toBe(true);
    expect(scene.bench.slots).toEqual(assembled.bench.slots);
    await settledFrame(page);
    const { render } = await screen(page);
    expect(render.calls).toBeGreaterThanOrEqual(1);
    expect(render.calls).toBeLessThanOrEqual(24);

    await chooseBenchView(page, 'schematic');
    const back = await screen(page);
    expect(Object.values(back.bench.schematic.slots)).toEqual(RIGHT_BENCH[id].map(() => 'mounted'));
    expectNoConsoleErrors(errors);
  });
}

test('the longest schematic legend reflows at 320 px with text at 200 %', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackConsoleErrors(page);
  const id = CHAPTER_IDS.reduce((longest, next) => (partCount(next) > partCount(longest) ? next : longest));
  await page.setViewportSize({ width: 320, height: 640 });

  await openChapterBench(page, id);
  await setTextScale(page, 2);
  await assembleReady(page, id);
  await expectNoHorizontalScroll(page);
  await expectTargetsAtLeast(page, 44);
  const legend = await page.locator('.schematic-legend').evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
  }));
  expect(legend.scroll).toBeLessThanOrEqual(legend.client);
  expectNoConsoleErrors(errors);
});
