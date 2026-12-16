import { test, expect } from './helpers/cards-test.js';
import { expectedTextInPage } from './helpers/ch04.js';
import { historicalChart, legendParams, readChapter } from './helpers/historical.js';
import { expectMarks, reachChapter4Verdict } from './helpers/historical-more.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const ch04Points = readChapter('ch04').historical.points;

async function combinedText(page, depth) {
  const lines = await Promise.all(
    ch04Points.map(async (point) => {
      const { value, upper } = await legendParams(page, point);
      return expectedTextInPage(page, 'ch04.historicalLine', depth, { value, upper });
    }),
  );
  const joined = await page.evaluate(
    (lines) => new Intl.ListFormat(document.documentElement.lang, { style: 'long', type: 'conjunction' }).format(lines),
    lines,
  );
  const { authors, journal, volume, pages, year } = await legendParams(page, ch04Points[0]);
  return expectedTextInPage(page, 'ch04.historicalAll', depth, {
    authors,
    journal,
    volume,
    pages,
    year,
    lines: joined,
  });
}

test.describe('chapter 4 combined historical legend', () => {
  test('at 360 px the researcher sees one legend for the four lines', async ({ page }) => {
    test.setTimeout(180000);
    const errors = trackConsoleErrors(page);
    await page.setViewportSize({ width: 360, height: 640 });
    await reachChapter4Verdict(page, 'researcher');
    await expectMarks(page, ch04Points);

    const legends = page.locator('.legend-historical');
    await expect(legends).toHaveCount(1);
    const legend = legends.first();
    await expect(legend).toBeVisible();
    await expect(legend).not.toHaveAttribute('aria-hidden', 'true');
    const text = await legend.textContent();
    expect(text.split('Balmer').length - 1).toBe(1);
    for (const point of ch04Points) {
      const { value } = await legendParams(page, point);
      expect(text).toContain(value);
    }
    await expect(legend).toHaveText(await combinedText(page, 'researcher'));

    for (const point of ch04Points) {
      await expect(historicalChart(page, point.id).locator(`[data-historical="${point.id}"]`)).toHaveAttribute(
        'data-value',
        String(point.value),
      );
    }
    expectNoConsoleErrors(errors);
  });

  test('at the enthusiast depth the same single legend appears', async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 360, height: 640 });
    await reachChapter4Verdict(page, 'enthusiast');
    const legends = page.locator('.legend-historical');
    await expect(legends).toHaveCount(1);
    await expect(legends.first()).toHaveText(await combinedText(page, 'enthusiast'));
  });
});
