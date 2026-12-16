import { test, expect } from './helpers/cards-test.js';
import { expectStage, screen } from './helpers/game.js';
import { expectReopenAtBaseline, memoryCounts } from './helpers/budgets.js';
import { matrixChapters, openChapter } from './helpers/matrix.js';
import { chooseBenchView } from './helpers/schematic.js';

async function toBench(page, chapter) {
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap(`.chapter-card[data-hypothesis="${chapter.hypotheses[0].id}"] button:not(.term)`);
  await expectStage(page, 'bench');
}

test.describe('budget controls', () => {
  test('a wrong baseline makes the reopen check fail', async ({ page }) => {
    test.setTimeout(120000);
    const chapter = matrixChapters()[0];
    await openChapter(page, chapter);
    const baseline = await memoryCounts(page);
    await toBench(page, chapter);
    const wrong = { ...baseline, geometries: baseline.geometries + 1 };
    await expect(expectReopenAtBaseline(page, wrong, 1)).rejects.toThrow();
  });

  test('the right baseline passes and the bench compiles programs', async ({ page }) => {
    test.setTimeout(120000);
    const chapter = matrixChapters()[0];
    await openChapter(page, chapter);
    const baseline = await memoryCounts(page);
    await toBench(page, chapter);
    await chooseBenchView(page, '3d');
    await expect.poll(async () => (await memoryCounts(page)).programs).toBeGreaterThanOrEqual(1);
    await expectReopenAtBaseline(page, baseline, 1);
    expect((await screen(page)).screen).toBe('chapter');
  });
});
