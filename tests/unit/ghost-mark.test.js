import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ghostOf, restoredPrediction } from '../../src/ui/chapter-views.js';
import { legendsView } from '../../src/ui/chapter-result.js';
import { sameCurve } from '../../src/ui/nature-rules.js';

const ch01 = JSON.parse(readFileSync('data/chapters/ch01.json', 'utf8'));

function fakeDoc() {
  return {
    documentElement: { lang: 'it' },
    createElement: () => ({ id: '', className: '', textContent: '' }),
  };
}

test('ghostOf turns a numeric prediction into a mark on the axis', () => {
  assert.deepEqual(ghostOf(ch01, 1.4), { mark: { temperature: 1673.15, value: 1.4 } });
});

test('ghostOf keeps the hypothesis for choice ids and undefined for unknown ids', () => {
  assert.equal(ghostOf(ch01, 'line').id, 'planck');
  assert.equal(ghostOf(ch01, 'unknown'), undefined);
});

test('a mark ghost is never the same curve as the chosen hypothesis', () => {
  assert.equal(sameCurve({ formula: 'planck' }, { mark: { temperature: 1673.15, value: 1.4 } }), false);
});

test('legendsView shows the mark legend with two decimals', () => {
  const t = (key, { params }) => `${key} ${JSON.stringify(params)}`;
  const nodes = legendsView({
    doc: fakeDoc(),
    t,
    chosen: { formula: 'planck', person: 'Planck' },
    ghost: { mark: { temperature: 1673.15, value: 1.4 } },
  });
  assert.equal(nodes.length, 2);
  assert.equal(nodes[1].className, 'legend-ghost');
  assert.match(nodes[1].textContent, /"value":"1,40"/);
});

test('a restored numeric prediction is clamped to the axis', () => {
  assert.equal(restoredPrediction(ch01, 5), 1.7);
  assert.equal(restoredPrediction(ch01, -1), 0);
  assert.equal(restoredPrediction(ch01, 1.4), 1.4);
});

test('a restored choice id or null passes through, a number without an axis is dropped', () => {
  assert.equal(restoredPrediction(ch01, 'line'), 'line');
  assert.equal(restoredPrediction(ch01, null), null);
  const noAxis = { ...ch01, prediction: { choices: ch01.prediction.choices } };
  assert.equal(restoredPrediction(noAxis, 1.4), null);
});
