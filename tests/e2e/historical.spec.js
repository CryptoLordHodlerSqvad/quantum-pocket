import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectStage, screen } from './helpers/game.js';
import {
  expectedTextInPage as ch06Text,
  openChapter6,
  playToVerdict as ch06Play,
} from './helpers/ch06.js';
import {
  expectedTextInPage as ch07Text,
  openChapter7,
  playToVerdict as ch07Play,
} from './helpers/ch07.js';
import {
  expectedTextInPage as ch10Text,
  openChapter10,
  playToVerdict as ch10Play,
  settleStamp as settleCh10,
} from './helpers/ch10.js';
import {
  expectTipBetween,
  historicalChart,
  legendParams,
  readChapter,
  setRange,
} from './helpers/historical.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

const CHAPTERS = [
  {
    id: 'ch06',
    open: openChapter6,
    play: (page, depth) => ch06Play(page, depth, 'compton', 'longer'),
    text: ch06Text,
    tip: { axis: 'x', from: 72, to: 74, side: 'top' },
  },
  {
    id: 'ch07',
    open: openChapter7,
    play: (page, depth) => ch07Play(page, depth, 'debroglie', 'moves'),
    text: ch07Text,
    tip: { axis: 'x', from: 40, to: 60, side: 'top' },
  },
  {
    id: 'ch10',
    open: openChapter10,
    play: (page, depth) => ch10Play(page, depth, 'quantum', 'above'),
    text: ch10Text,
    tip: { axis: 'y', from: 2, to: 3, side: 'left' },
  },
];

async function reachVerdict(page, chapter, depth) {
  await chapter.open(page);
  await page.tap(`[data-depth="${depth}"]`);
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await chapter.play(page, depth);
}

function pointOf(chapter) {
  return readChapter(chapter.id).historical.points[0];
}

for (const chapter of CHAPTERS) {
  test(`${chapter.id} historical mark and legend at the researcher depth come from the data`, async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);
    const point = pointOf(chapter);
    await reachVerdict(page, chapter, 'researcher');

    const mark = page.locator(`svg [data-historical="${point.id}"]`);
    await expect(mark).toHaveCount(1);
    await expect(mark).toHaveAttribute('data-value', String(point.value));
    await expect(mark).not.toHaveClass(/chart-point/);
    await expect(page.locator('.chart-point:has(polygon)')).toHaveCount(0);
    await expect(page.locator('.legend-historical')).toHaveCount(1);
    await expect(page.locator('.legend-historical')).toHaveText(
      await chapter.text(page, `${chapter.id}.historical`, 'researcher', await legendParams(page, point)),
    );
    await expectTipBetween(page, point.id, chapter.tip);
    expectNoConsoleErrors(errors);
  });
}

test('ch06 the mark leaves with the 45 degree angle and comes back at 90', async ({ page }) => {
  test.setTimeout(180000);
  await reachVerdict(page, CHAPTERS[0], 'researcher');
  await expect(page.locator('[data-historical]')).toHaveCount(1);

  await page.tap('[data-angle="45"]');
  await expect.poll(async () => (await screen(page)).angle).toBe(45);
  await expect(page.locator('[data-historical]')).toHaveCount(0);

  await page.tap('[data-angle="90"]');
  await expect.poll(async () => (await screen(page)).angle).toBe(90);
  await expect(page.locator('[data-historical]')).toHaveCount(1);
});

test('ch07 the mark leaves at 64 V and comes back at 54 V', async ({ page }) => {
  test.setTimeout(180000);
  await reachVerdict(page, CHAPTERS[1], 'researcher');
  await expect(page.locator('[data-historical]')).toHaveCount(1);

  await setRange(page, '#ch07-voltage', 64);
  await expect(page.locator('#ch07-voltage')).toHaveValue('64');
  await expect(page.locator('[data-historical]')).toHaveCount(0);

  await setRange(page, '#ch07-voltage', 54);
  await expect(page.locator('#ch07-voltage')).toHaveValue('54');
  await expect(page.locator('[data-historical]')).toHaveCount(1);
});

test('ch10 at the explorer depth shows no historical mark and no legend', async ({ page }) => {
  test.setTimeout(180000);
  await reachVerdict(page, CHAPTERS[2], 'explorer');
  await expect(page.locator('[data-historical]')).toHaveCount(0);
  await expect(page.locator('.legend-historical')).toHaveCount(0);
});

test.describe('ch10 historical mark: accessibility and layout', () => {
  test('the verdict passes axe in light, dark and Italian, with touch targets', async ({ page }) => {
    test.setTimeout(180000);
    await reachVerdict(page, CHAPTERS[2], 'researcher');
    await settleCh10(page);
    await expectNoAxeViolations(page);
    await expectTargetsAtLeast(page, 44);

    await page.emulateMedia({ colorScheme: 'dark' });
    await expectNoAxeViolations(page);
  });

  test('the legend fits at 320 px with text at 200 %', async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 320, height: 640 });
    await reachVerdict(page, CHAPTERS[2], 'researcher');
    await setTextScale(page, 2);
    await expect(page.locator('.legend-historical')).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expect(historicalChart(page, 'aspect1982')).toBeVisible();
  });
});

test.describe('ch10 historical mark in Italian', () => {
  test.use({ locale: 'it-IT' });

  test('the Italian verdict passes axe and shows the mark', async ({ page }) => {
    test.setTimeout(180000);
    await reachVerdict(page, CHAPTERS[2], 'researcher');
    await settleCh10(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    await expect(page.locator('[data-historical="aspect1982"]')).toHaveCount(1);
    await expectNoAxeViolations(page);
  });
});
