import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { screen, reachBench } from './helpers/game.js';
import { chooseBenchView } from './helpers/schematic.js';
import { BENCH_TOKENS } from '../../src/render/bench-palette.js';

const TOKENS = Object.values(BENCH_TOKENS);

async function readStageTokens(page) {
  return page.evaluate((tokens) => {
    const stage = document.querySelector('.bench-stage');
    const css = getComputedStyle(stage);
    const values = Object.fromEntries(tokens.map((t) => [t, css.getPropertyValue(t).trim()]));
    return { values, style: stage.closest('[data-style]').dataset.style };
  }, TOKENS);
}

function expectRolesFollow(palette, tokens) {
  for (const [role, token] of Object.entries(BENCH_TOKENS)) {
    expect(palette[role], `${role} follows ${token}`).toBe(tokens[token]);
  }
}

test('bench palette: the 3D colours follow the lab tokens, light and dark, without a reload', async ({
  page,
}) => {
  const errors = trackConsoleErrors(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./?seed=7');
  await reachBench(page);
  await chooseBenchView(page, '3d');

  const light = await readStageTokens(page);
  expect(light.style).toBe('lab');
  expect(light.values['--mark']).not.toBe('');
  await expect
    .poll(async () => (await screen(page)).bench.scene.palette?.body)
    .toBe(light.values['--text']);
  expectRolesFollow((await screen(page)).bench.scene.palette, light.values);
  const litLight = (await screen(page)).bench.scene.palette.lit;

  await page.emulateMedia({ colorScheme: 'dark' });
  let dark;
  await expect
    .poll(async () => {
      dark = await readStageTokens(page);
      const { palette } = (await screen(page)).bench.scene;
      return palette.body === dark.values['--text'];
    })
    .toBe(true);
  expectRolesFollow((await screen(page)).bench.scene.palette, dark.values);
  expect((await screen(page)).bench.scene.palette.lit).not.toBe(litLight);
  expectNoConsoleErrors(errors);
});
