import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';

const FADING_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Settle</title>
<style>
  body { background: #fff; color: #222; }
  #fading { animation: fade 4s linear both; }
  @keyframes fade { from { opacity: 0.1; } to { opacity: 1; } }
  #pulse { animation: pulse 1s linear infinite; display: inline-block; }
  @keyframes pulse { from { transform: scale(1); } to { transform: scale(1.1); } }
</style>
</head>
<body>
<main>
  <h1>Settle</h1>
  <p id="fading">Fading text</p>
</main>
</body>
</html>`;

test.describe('axe waits for finite animations', () => {
  test('expectNoAxeViolations audits only after every finite animation has finished', async ({ page }) => {
    await page.setContent(FADING_PAGE.replace('<h1>', '<span id="pulse">o</span><h1>'));
    const fadingState = await page.evaluate(() => document.getElementById('fading').getAnimations()[0].playState);
    expect(fadingState).toBe('running');
    await expectNoAxeViolations(page);
    const states = await page.evaluate(() =>
      document.getAnimations().map((animation) => ({
        finite: Number.isFinite(animation.effect.getComputedTiming().endTime),
        playState: animation.playState,
      })),
    );
    expect(states.filter(({ finite }) => finite).every(({ playState }) => playState === 'finished')).toBe(true);
    const pulseState = await page.evaluate(() => document.getElementById('pulse').getAnimations()[0].playState);
    expect(pulseState).toBe('running');
  });

  test('expectNoAxeViolations passes once the fade has finished', async ({ page }) => {
    await page.setContent(FADING_PAGE);
    await expectNoAxeViolations(page);
  });

  test('expectNoAxeViolations does not hang on an infinite animation', async ({ page }) => {
    await page.setContent(FADING_PAGE.replace('<h1>', '<span id="pulse">o</span><h1>'));
    await expectNoAxeViolations(page);
  });
});
