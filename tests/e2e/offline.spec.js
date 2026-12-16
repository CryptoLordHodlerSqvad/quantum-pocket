import { test, expect } from './helpers/cards-test.js';
import { waitForGame } from './helpers/game.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const BUILT_URL = 'http://127.0.0.1:4174/quantum-pocket/';
const OFFLINE_NETWORK_ERROR = 'ERR_INTERNET_DISCONNECTED';

test.skip(
  ({ browserName }) => browserName === 'webkit',
  'service workers are best effort on Playwright WebKit; checked by hand',
);

test('built site keeps playing offline from the service worker cache', async ({ page, context }) => {
  const errors = trackConsoleErrors(page);
  await page.goto(BUILT_URL);
  const controlled = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    return navigator.serviceWorker.controller !== null;
  });
  if (!controlled) {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  }

  await context.setOffline(true);
  await page.reload();
  await waitForGame(page);
  const screen = await page.evaluate(
    () => JSON.parse(window.__game.render_game_to_text()).screen,
  );
  expect(screen).toBe('shell');
  expectNoConsoleErrors(errors.filter((text) => !text.includes(OFFLINE_NETWORK_ERROR)));
});
