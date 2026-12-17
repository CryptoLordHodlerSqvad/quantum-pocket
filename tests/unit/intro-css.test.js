import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const onboardingCss = await readFile(new URL('css/onboarding.css', root), 'utf8');
const indexHtml = await readFile(new URL('index.html', root), 'utf8');

test('onboarding.css keeps the intro hidden when its hidden attribute is set', () => {
  assert.ok(onboardingCss.includes('#intro[hidden]'));
});

test('index.html links onboarding.css right after steps.css', () => {
  const steps = '<link rel="stylesheet" href="./css/steps.css">';
  const onboarding = '<link rel="stylesheet" href="./css/onboarding.css">';
  assert.ok(indexHtml.includes(`${steps}\n${onboarding}\n`));
});
