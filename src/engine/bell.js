import { correlation, measurePair } from './qubit2.js';

/** The four CHSH pairs of settings (keys of the angles object), cycled in turn as static polarizers. */
export const SETTINGS = Object.freeze([
  ['a', 'b'],
  ['a', 'bPrime'],
  ['aPrime', 'b'],
  ['aPrime', 'bPrime'],
]);

const SIGNS = [1, -1, 1, 1];

/** Fewest pairs per setting before chshEstimate gives a value. */
export const MIN_PAIRS_PER_SETTING = 2;

function assertAngles(angles) {
  for (const key of SETTINGS.flat()) {
    if (!Number.isFinite(angles[key])) throw new RangeError(`angle ${key} must be finite, got ${angles[key]}`);
  }
}

function countPairs(tallies) {
  return tallies.reduce((sum, t) => sum + t.pairs, 0);
}

/** CHSH S = E(a,b) - E(a,b') + E(a',b) + E(a',b') from the exact correlations; angles in radians. */
export function chshS(state, angles) {
  assertAngles(angles);
  return SETTINGS.reduce(
    (sum, [x, y], k) => sum + SIGNS[k] * correlation(state, angles[x], angles[y]),
    0,
  );
}

/** One tally per setting: pairs measured, sum of the products of results, and passes on each side. */
export function createTallies() {
  return SETTINGS.map(() => ({ pairs: 0, productSum: 0, passA: 0, passB: 0 }));
}

/** Measures count more pairs, the setting of pair i being i modulo 4; pair i draws from stream.event(i). */
export function measurePairs(tallies, state, angles, count, stream) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`count must be a non-negative integer, got ${count}`);
  }
  const start = countPairs(tallies);
  for (let j = 0; j < count; j += 1) {
    const i = start + j;
    const k = i % SETTINGS.length;
    const [x, y] = SETTINGS[k];
    const draws = stream.event(i);
    const r = measurePair(state, angles[x], angles[y], draws.next(), draws.next());
    const t = tallies[k];
    t.pairs += 1;
    t.productSum += r.a * r.b;
    t.passA += r.a === 1 ? 1 : 0;
    t.passB += r.b === 1 ? 1 : 0;
  }
  return tallies;
}

function sumOf(tallies, key) {
  return tallies.reduce((sum, t) => sum + t[key], 0);
}

/** Estimate of S with its error bar (standard error of the mean of each setting), null until every setting has pairs. */
export function chshEstimate(tallies) {
  if (tallies.some((t) => t.pairs < MIN_PAIRS_PER_SETTING)) return null;
  let S = 0;
  let variance = 0;
  tallies.forEach((t, k) => {
    const mean = t.productSum / t.pairs;
    S += SIGNS[k] * mean;
    variance += (1 - mean * mean) / (t.pairs - 1);
  });
  const pairs = countPairs(tallies);
  return Object.freeze({
    S,
    error: Math.sqrt(variance),
    pairs,
    passA: sumOf(tallies, 'passA') / pairs,
    passB: sumOf(tallies, 'passB') / pairs,
  });
}
