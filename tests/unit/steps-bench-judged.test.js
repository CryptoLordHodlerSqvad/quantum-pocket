import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSteps } from '../../src/ui/steps-view.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
const chapterScreen = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
const noop = () => {};

function create() {
  return createSteps({
    doc: null,
    t: (key) => key,
    chapter,
    seed: 1,
    depth: () => null,
    tried: [],
    onTest: noop,
    onStep: noop,
    onDone: noop,
    refresh: noop,
  });
}

test('a judged bench law advances past its bench step', () => {
  const steps = create();
  steps.restore({ step: 2 });
  steps.judged('planck');
  assert.equal(steps.state().id, 'rubensKurlbaum');
  steps.judged('wien');
  assert.equal(steps.state().id, 'rayleigh');
});

test('judging a law on a bet step changes nothing', () => {
  const steps = create();
  steps.judged('wien');
  assert.equal(steps.state().id, 'paschen');
});

test('chapter screen reports the verdict to the steps', () => {
  assert.match(chapterScreen, /steps\?\.judged\(hypothesis\);/);
});
