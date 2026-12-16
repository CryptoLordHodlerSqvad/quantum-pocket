import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { HOME_YAW, turnBench, view } from './helpers/view.js';
import { reachBench } from './helpers/game.js';
import { chooseBenchView } from './helpers/schematic.js';

const SKIP_REASON = 'touch gestures are dispatched through the Chromium CDP';
const ROUNDS = 5;

test('bench view: repeated turn and reset with reduced motion always goes home', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', SKIP_REASON);
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  for (let round = 0; round < ROUNDS; round += 1) {
    await turnBench(page);
    await page.tap('.bench-reset');
    expect((await view(page)).yaw).toBeCloseTo(HOME_YAW, 1);
  }
  expectNoConsoleErrors(errors);
});
