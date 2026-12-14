import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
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
  test('a raw axe run during the fade reports color-contrast', async ({ page }) => {
    await page.setContent(FADING_PAGE.replace('fade 4s', 'fade 60s'));
    await page.waitForFunction(() => document.getAnimations().some((animation) => animation.playState === 'running' && animation.currentTime > 0));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations.map(({ id }) => id)).toContain('color-contrast');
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
