import { test, expect } from './helpers/cards-test.js';
import { trackConsoleErrors, expectNoConsoleErrors } from './helpers/page-checks.js';
import { screen } from './helpers/game.js';

const PROGRESS_KEY = 'quantum-pocket.progress';

async function seedSave(page, save) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, value);
    },
    { key: PROGRESS_KEY, value: JSON.stringify(save) },
  );
}

test('the notebook dot survives a resume onto pages that just arrived', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await seedSave(page, {
    version: 1,
    chapter: 'ch01',
    snapshot: { temperature: null, challenges: [], stage: 'predict', hypothesis: 'wien', tried: [] },
  });
  await page.goto('./?seed=7');
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');

  expect((await screen(page)).notebook.dot).toBe(true);
  await expect(page.locator('.notebook-dot')).not.toHaveAttribute('hidden');
  expectNoConsoleErrors(errors);
});
