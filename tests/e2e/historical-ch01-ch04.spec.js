import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectedTextInPage } from './helpers/ch04.js';
import { historicalChart, legendParams, readChapter } from './helpers/historical.js';
import {
  ch01LegendText,
  expectLegends,
  expectMarks,
  expectMarkInsidePlot,
  expectXTipBetween,
  expectYTipBetween,
  reachChapter1Verdict,
  reachChapter4Verdict,
} from './helpers/historical-more.js';
import {
  expectNoConsoleErrors,
  expectNoHorizontalScroll,
  expectTargetsAtLeast,
  setTextScale,
  trackConsoleErrors,
} from './helpers/page-checks.js';

const ch01Points = readChapter('ch01').historical.points;
const ch04Points = readChapter('ch04').historical.points;

const CH04_RANGES = {
  angstromHDelta: [400, 450],
  angstromHGamma: [400, 450],
  angstromHBeta: [450, 500],
  angstromHAlpha: [650, 700],
};

async function ch04Legends(page) {
  const lines = await Promise.all(
    ch04Points.map(async (point) => {
      const { value, upper } = await legendParams(page, point);
      return expectedTextInPage(page, 'ch04.historicalLine', 'researcher', { value, upper });
    }),
  );
  const joined = await page.evaluate(
    (lines) => new Intl.ListFormat(document.documentElement.lang, { style: 'long', type: 'conjunction' }).format(lines),
    lines,
  );
  const { authors, journal, volume, pages, year } = await legendParams(page, ch04Points[0]);
  return [
    await expectedTextInPage(page, 'ch04.historicalAll', 'researcher', {
      authors,
      journal,
      volume,
      pages,
      year,
      lines: joined,
    }),
  ];
}

test.describe('chapter 1 historical mark', () => {
  test('at the researcher depth the mark and legend come from the data', async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);
    await reachChapter1Verdict(page, 'researcher');
    await expectMarks(page, ch01Points);
    await expectLegends(page, [await ch01LegendText(page, ch01Points[0])]);

    const point = ch01Points[0];
    const chart = historicalChart(page, point.id);
    await expectYTipBetween(chart, point.id, point.value);
    expectNoConsoleErrors(errors);
  });

  test('at the explorer depth there is no mark and no legend', async ({ page }) => {
    test.setTimeout(180000);
    await reachChapter1Verdict(page, 'explorer');
    await expect(page.locator('[data-historical]')).toHaveCount(0);
    await expect(page.locator('.legend-historical')).toHaveCount(0);
  });
});

test.describe('chapter 4 historical marks', () => {
  test('at the researcher depth the four marks and the combined legend come from the data', async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);
    await reachChapter4Verdict(page, 'researcher');
    await expectMarks(page, ch04Points);
    await expectLegends(page, await ch04Legends(page));

    for (const point of ch04Points) {
      const [from, to] = CH04_RANGES[point.id];
      await expectXTipBetween(historicalChart(page, point.id), point.id, from, to);
      await expectMarkInsidePlot(historicalChart(page, point.id), point.id);
    }
    expectNoConsoleErrors(errors);
  });

  test('at the explorer depth there are no marks and no legends', async ({ page }) => {
    test.setTimeout(180000);
    await reachChapter4Verdict(page, 'explorer');
    await expect(page.locator('[data-historical]')).toHaveCount(0);
    await expect(page.locator('.legend-historical')).toHaveCount(0);
  });

  test('the verdict passes axe in light and dark, with touch targets', async ({ page }) => {
    test.setTimeout(180000);
    await reachChapter4Verdict(page, 'researcher');
    await expectNoAxeViolations(page);
    await expectTargetsAtLeast(page, 44);

    await page.emulateMedia({ colorScheme: 'dark' });
    await expectNoAxeViolations(page);
  });

  test('the combined legend fits at 320 px with text at 200 %', async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 320, height: 640 });
    await reachChapter4Verdict(page, 'researcher');
    await setTextScale(page, 2);
    const legends = page.locator('.legend-historical');
    await expect(legends).toHaveCount(1);
    for (const legend of await legends.all()) {
      await expect(legend).toBeVisible();
    }
    await expectNoHorizontalScroll(page);
  });
});
