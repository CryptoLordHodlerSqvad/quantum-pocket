import assert from 'node:assert/strict';

const KS_TERMS = 100;
const KS_SERIES_MIN_T = 0.2;

export function binomialSigma(n, p) {
  return Math.sqrt(n * p * (1 - p));
}

export function withinSigma(observed, expected, sigma, k = 4) {
  return Math.abs(observed - expected) <= k * sigma;
}

export function expectWithinSigma(observed, expected, sigma, k = 4) {
  const z = (observed - expected) / sigma;
  assert.ok(
    withinSigma(observed, expected, sigma, k),
    `observed ${observed}, expected ${expected}, sigma ${sigma}, z ${z}, limit ${k} sigma`,
  );
}

export function ksStatistic(samples, cdf) {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  let d = 0;
  for (let i = 0; i < n; i += 1) {
    const f = cdf(sorted[i]);
    d = Math.max(d, f - i / n, (i + 1) / n - f);
  }
  return d;
}

export function ksPValue(d, n) {
  const t = (Math.sqrt(n) + 0.12 + 0.11 / Math.sqrt(n)) * d;
  if (t < KS_SERIES_MIN_T) return 1;
  let sum = 0;
  for (let k = 1; k <= KS_TERMS; k += 1) {
    sum += (k % 2 === 1 ? 1 : -1) * Math.exp(-2 * k * k * t * t);
  }
  return Math.min(1, Math.max(0, 2 * sum));
}
