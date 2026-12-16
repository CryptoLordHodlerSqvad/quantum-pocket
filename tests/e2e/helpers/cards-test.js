import { readFileSync } from 'node:fs';
import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

const CHAPTER = JSON.parse(readFileSync(new URL('../../../data/chapters/ch01.json', import.meta.url), 'utf8'));

const ORIGINAL_MOMENTS = {
  beckmann: { at: 'read' },
  'wien-necessary': { at: 'verdict', hypothesis: 'wien' },
  'same-session': { at: 'verdict', hypothesis: 'planck' },
};

export async function stripSteps(target) {
  await target.route('**/data/chapters/ch01.json', async (route) => {
    const chapter = structuredClone(CHAPTER);
    delete chapter.steps;
    for (const anecdote of chapter.anecdotes) {
      if (!('step' in anecdote)) continue;
      delete anecdote.step;
      Object.assign(anecdote, ORIGINAL_MOMENTS[anecdote.id]);
    }
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(chapter) });
  });
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await stripSteps(page);
    await use(page);
  },
});
