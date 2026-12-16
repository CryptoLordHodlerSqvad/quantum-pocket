import { test, expect } from './helpers/cards-test.js';
import { advance } from './helpers/explore.js';
import { waitForGame } from './helpers/journey.js';
import { expectNoConsoleErrors, setTextScale, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, expectStage } from './helpers/game.js';

const firstCardTop = (page) => page.locator('.chapter-card').first().evaluate((node) => node.getBoundingClientRect().top);

for (const depth of ['explorer', 'enthusiast', 'researcher']) {
  test(`hypotheses at 200% text, ${depth}: the idle line does not move the first card`, async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('./?seed=7');
    await waitForGame(page);
    await setTextScale(page, 2);
    await page.tap('#chapter-entry');
    await expectStage(page, 'read');
    await page.tap(`[data-depth="${depth}"]`);
    await page.tap('#chapter-action');
    await expectStage(page, 'hypotheses');

    const before = await firstCardTop(page);
    await advance(page, 21000);
    expect((await screen(page)).idle).toBe(true);
    expect(await firstCardTop(page)).toBe(before);
    const fit = await page.locator('#chapter-aid-line').evaluate((node) => ({
      overflow: node.scrollWidth - node.clientWidth,
      right: node.getBoundingClientRect().right,
      edge: document.querySelector('#chapter').getBoundingClientRect().right,
    }));
    expect(fit.overflow).toBeLessThanOrEqual(0);
    expect(fit.right).toBeLessThanOrEqual(fit.edge);
    expectNoConsoleErrors(errors);
  });
}
