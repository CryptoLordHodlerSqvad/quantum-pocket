import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answer as answerCh01, measurePoints } from '../../src/chapters/ch01.js';
import { answer as answerCh10 } from '../../src/chapters/ch10.js';
import { answer as answerCh11 } from '../../src/chapters/ch11.js';
import { outcomeOf } from '../../src/chapters/outcome.js';

function readJson(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

const ch01 = readJson('../../data/chapters/ch01.json');
const ch10 = readJson('../../data/chapters/ch10.json');
const ch11 = readJson('../../data/chapters/ch11.json');
const noHolds = () => false;

test('ch01 answer reads the point at the predicted temperature', () => {
  const points = measurePoints(ch01.experiment, 7);
  const point = points.find((p) => p.temperature === 1673.15);
  assert.deepEqual(answerCh01(ch01, points), {
    value: point.value,
    error: ch01.experiment.noise,
    params: { temperature: 1400 },
  });
});

test('ch01 answer is null without a point at the predicted temperature', () => {
  assert.equal(answerCh01(ch01, []), null);
});

test('ch10 answer maps S and its error', () => {
  assert.deepEqual(answerCh10(ch10, { S: 2.7, error: 0.1 }), {
    value: 2.7,
    error: 0.1,
    params: {},
  });
});

test('ch11 answer maps V and its error', () => {
  assert.deepEqual(answerCh11(ch11, { V: 0.7, error: 0.03 }), {
    value: 0.7,
    error: 0.03,
    params: {},
  });
});

test('number outcome within the error', () => {
  const answer = { value: 1.4249, error: 0.02, params: { temperature: 1400 } };
  assert.deepEqual(
    outcomeOf({ chapter: ch01, ghost: { mark: { value: 1.4 } }, answer, holdsFor: noHolds }),
    { kind: 'number', predicted: 1.4, measured: 1.42, error: 0.02, within: true, params: { temperature: 1400 } },
  );
});

test('number outcome outside the error', () => {
  const answer = { value: 1.4351, error: 0.02, params: { temperature: 1400 } };
  const outcome = outcomeOf({ chapter: ch01, ghost: { mark: { value: 1.4 } }, answer, holdsFor: noHolds });
  assert.equal(outcome.measured, 1.44);
  assert.equal(outcome.within, false);
});

test('number outcome rounds with the axis decimals of ch11', () => {
  const answer = { value: 0.7049, error: 0.02, params: {} };
  const outcome = outcomeOf({ chapter: ch11, ghost: { mark: { value: 1 } }, answer, holdsFor: noHolds });
  assert.deepEqual(outcome, { kind: 'number', predicted: 1, measured: 0.7, error: 0.02, within: false, params: {} });
});

test('number outcome rounds with decimals 0 of a fake axis', () => {
  const chapter = { prediction: { axis: { decimals: 0 } } };
  const answer = { value: 2.6, error: 0.4, params: {} };
  const outcome = outcomeOf({ chapter, ghost: { mark: { value: 2.2 } }, answer, holdsFor: noHolds });
  assert.deepEqual(outcome, { kind: 'number', predicted: 2, measured: 3, error: 0, within: false, params: {} });
});

test('choice outcome agrees when the hypothesis holds', () => {
  const ghost = { id: 'quantum' };
  const seen = [];
  const holdsFor = (g) => {
    seen.push(g);
    return true;
  };
  assert.deepEqual(outcomeOf({ chapter: ch10, ghost, answer: null, holdsFor }), {
    kind: 'choice',
    hypothesis: 'quantum',
    agrees: true,
  });
  assert.deepEqual(seen, [ghost]);
});

test('choice outcome disagrees when the hypothesis fails', () => {
  const outcome = outcomeOf({ chapter: ch10, ghost: { id: 'local' }, answer: null, holdsFor: () => false });
  assert.equal(outcome.agrees, false);
});

test('unknown outcome for an undefined ghost', () => {
  assert.deepEqual(outcomeOf({ chapter: ch01, ghost: undefined, answer: null, holdsFor: noHolds }), {
    kind: 'unknown',
  });
});

test('number ghost without an answer gives null', () => {
  assert.equal(
    outcomeOf({ chapter: ch01, ghost: { mark: { value: 1.4 } }, answer: null, holdsFor: noHolds }),
    null,
  );
});

test('number outcome on real ch01 data agrees with its own figures', () => {
  const answer = answerCh01(ch01, measurePoints(ch01.experiment, 7));
  const outcome = outcomeOf({ chapter: ch01, ghost: { mark: { value: 1.4 } }, answer, holdsFor: noHolds });
  assert.equal(outcome.kind, 'number');
  assert.equal(outcome.within, Math.abs(1.4 - outcome.measured) <= outcome.error + 1e-9);
});
