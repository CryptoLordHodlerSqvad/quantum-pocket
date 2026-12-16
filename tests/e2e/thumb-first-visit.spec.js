import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/cards-test.js';
import { expectStage } from './helpers/game.js';
import { openChapter } from './helpers/matrix.js';

const CHAPTER_IDS = ['ch01', 'ch03', 'ch08', 'ch09'];

function readChapter(id) {
  return JSON.parse(readFileSync(new URL(`../../data/chapters/${id}.json`, import.meta.url), 'utf8'));
}

for (const id of CHAPTER_IDS) {
  test(`${id}: every hypothesis card shows its curve on the first visit`, async ({ page }) => {
    const chapter = readChapter(id);
    await openChapter(page, chapter);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    const cards = page.locator('.chapter-card');
    await expect(cards).toHaveCount(chapter.hypotheses.filter((hypothesis) => hypothesis.view === 'then').length);

    for (const thumb of await page.locator('.chapter-card .chart-thumb').all()) {
      await thumb.scrollIntoViewIfNeeded();
      const drawn = await thumb.evaluate((svg) => ({
        polyPoints: [...svg.querySelectorAll('polyline')].reduce((sum, line) => sum + line.points.numberOfItems, 0),
        dots: svg.querySelectorAll('.chart-point').length,
      }));
      expect(drawn.polyPoints >= 2 || drawn.dots >= 1).toBe(true);
      await expect
        .poll(() => thumb.evaluate((svg) => getComputedStyle(svg.querySelector('.chart-curves')).clipPath), {
          timeout: 3000,
        })
        .toBe('none');
    }
  });
}
