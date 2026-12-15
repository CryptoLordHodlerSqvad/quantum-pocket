import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStream } from '../../src/engine/rng.js';
import {
  binomialSigma,
  withinSigma,
  expectWithinSigma,
  ksStatistic,
  ksPValue,
} from '../helpers/stats.js';

const N = 20000;
const identity = (x) => x;

function uniformValues(purpose) {
  const stream = createStream(11, purpose);
  const values = [];
  for (let i = 0; i < N; i += 1) values.push(stream.at(i));
  return values;
}

test('binomialSigma and withinSigma follow the 4 sigma rule', () => {
  assert.equal(binomialSigma(10000, 0.5), 50);
  assert.equal(withinSigma(5200, 5000, 50), true);
  assert.equal(withinSigma(5201, 5000, 50), false);
});

test('ksStatistic gives the exact distance on small samples', () => {
  assert.equal(ksStatistic([0.5], identity), 0.5);
  const samples = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
  assert.ok(Math.abs(ksStatistic(samples, identity) - 0.1) < 1e-12);
});

test('ksPValue matches the Kolmogorov distribution', () => {
  assert.equal(ksPValue(0, 100), 1);
  assert.ok(Math.abs(ksPValue(0.134, 100) - 0.05) < 0.005);
  assert.ok(ksPValue(0.3, 100) < 1e-6);
});

test('physics stream is uniform on [0, 1)', () => {
  const d = ksStatistic(uniformValues('physics'), identity);
  assert.ok(ksPValue(d, N) > 0.001);
});

test('effects stream is uniform on [0, 1)', () => {
  const d = ksStatistic(uniformValues('effects'), identity);
  assert.ok(ksPValue(d, N) > 0.001);
});

test('physics stream mean is 0.5 within 4 sigma', () => {
  const values = uniformValues('physics');
  const mean = values.reduce((sum, v) => sum + v, 0) / N;
  expectWithinSigma(mean, 0.5, Math.sqrt(1 / 12 / N));
});
