/**
 * Naive classical models with the same inputs and outputs as the quantum
 * results in golden.json quantum_computer. Each one must miss the quantum value.
 */
import {
  modPow,
  gcd,
  continuedFractionDenominator,
} from '../../src/engine/shor-calculator.js';

/** One call f(0), then a guess of f(1): probability of the right XOR, averaged over the guesses. */
export function deutschClassical(f) {
  const known = f(0);
  const truth = known ^ f(1);
  const guesses = [0, 1];
  const hits = guesses.map((guess) => ((known ^ guess) === truth ? 1 : 0));
  return hits.reduce((sum, hit) => sum + hit, 0) / guesses.length;
}

/** Worst case of the deterministic strategy against an adversary that answers 0 while balance is possible. */
export function djDeterministicWorstCalls(n) {
  const half = 2 ** (n - 1);
  let calls = 0;
  let zeros = 0;
  let answer = 0;
  while (answer === 0) {
    calls += 1;
    answer = zeros < half ? 0 : 1;
    zeros += answer === 0 ? 1 : 0;
  }
  return calls;
}

/** k calls at uniform random inputs; 'constant' if all answers agree. */
export function djRandomized(f, n, k, uniform) {
  const size = 2 ** n;
  const answers = Array.from({ length: k }, () => f(Math.floor(uniform() * size)));
  return answers.every((answer) => answer === answers[0]) ? 'constant' : 'balanced';
}

/** Claims that trying every item in parallel finds the marked item with probability 1. */
export function groverParallel() {
  return 1;
}

/** calls distinct queries, then a uniform guess among the untested items (calls < N). */
export function groverClassical(N, calls) {
  const found = calls / N;
  return found + ((1 - found) / (N - calls));
}

/** Counting register with no interference: every outcome y has probability 1 / 2^t. */
export function shorUniformRegister(a, t, y) {
  return 1 / 2 ** t;
}

/** factorFromMeasurement without the a^r = 1 mod n check. */
export function factorWithoutCheck(a, n, y, t) {
  const r = continuedFractionDenominator(y, 2 ** t, n);
  if (r % 2 !== 0) return null;
  const h = modPow(a, r / 2, n);
  for (const candidate of [gcd(h - 1, n), gcd(h + 1, n)]) {
    if (candidate > 1 && candidate < n) return candidate;
  }
  return null;
}
