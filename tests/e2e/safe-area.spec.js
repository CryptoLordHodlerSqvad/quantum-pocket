import { test, expect } from '@playwright/test';

async function screen(page) {
  return page.evaluate(() => JSON.parse(window.__game.render_game_to_text()));
}

async function bottoms(page, inset) {
  if (inset > 0) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: inset } });
  }
  await page.goto('./?seed=7');
  await page.waitForFunction(() => Boolean(window.__game));
  const home = await page.locator('#main-action').evaluate((el) => el.getBoundingClientRect().bottom);
  await page.tap('#chapter-entry');
  await expect.poll(async () => (await screen(page)).screen).toBe('chapter');
  const { chapter, height } = await page.evaluate(() => ({
    chapter: document.querySelector('#chapter-action').getBoundingClientRect().bottom,
    height: window.innerHeight,
  }));
  return { home, chapter, height };
}

test('the action buttons stay above the bottom safe area', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'safe-area override is a Chromium CDP command');
  const without = await bottoms(page, 0);
  const withInset = await bottoms(page, 34);

  expect(withInset.home).toBeLessThanOrEqual(withInset.height - 34);
  expect(withInset.chapter).toBeLessThanOrEqual(withInset.height - 34);
  expect(without.home - withInset.home).toBeGreaterThanOrEqual(30);
  expect(without.chapter - withInset.chapter).toBeGreaterThanOrEqual(30);
});
