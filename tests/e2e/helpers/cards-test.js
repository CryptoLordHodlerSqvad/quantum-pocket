import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/data/chapters/ch01.json', async (route) => {
      const response = await route.fetch();
      const chapter = await response.json();
      delete chapter.steps;
      for (const anecdote of chapter.anecdotes) delete anecdote.step;
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(chapter) });
    });
    await use(page);
  },
});
