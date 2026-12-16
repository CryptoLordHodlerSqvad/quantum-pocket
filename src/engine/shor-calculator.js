/**
 * Classical post-processing of Shor's algorithm: turns a measured counting
 * register value y (t qubits, q = 2^t) into a factor of n.
 */

function assertInteger(name, value) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} must be a safe integer, got ${value}`);
  }
}

/**
 * base^exp mod mod, by repeated squaring. Small integers only: products
 * must stay within the safe integer range.
 */
export function modPow(base, exp, mod) {
  assertInteger('base', base);
  assertInteger('exp', exp);
  assertInteger('mod', mod);
  if (mod < 2) throw new RangeError(`mod must be at least 2, got ${mod}`);
  if (exp < 0) throw new RangeError(`exp must be non-negative, got ${exp}`);
  let result = 1;
  let square = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0) {
    if (e % 2 === 1) result = (result * square) % mod;
    square = (square * square) % mod;
    e = Math.floor(e / 2);
  }
  return result;
}

/** Non-negative greatest common divisor of two integers (gcd(0, 0) = 0). */
export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

/**
 * Denominator of the best rational approximation of y/q with denominator at
 * most maxDenominator: the last continued fraction convergent that fits.
 */
export function continuedFractionDenominator(y, q, maxDenominator) {
  let num = y;
  let den = q;
  let previous = 1;
  let current = 0;
  while (den !== 0) {
    const term = Math.floor(num / den);
    const next = term * current + previous;
    if (next > maxDenominator) break;
    previous = current;
    current = next;
    [num, den] = [den, num - term * den];
  }
  return current;
}

/**
 * Factor of n from the counting register value y with t qubits, for base a.
 * The order r is accepted only if a^r = 1 mod n and r is even; returns the
 * first non-trivial gcd of a^(r/2) ± 1 with n, or null.
 */
export function factorFromMeasurement(a, n, y, t) {
  const r = continuedFractionDenominator(y, 2 ** t, n);
  if (r % 2 !== 0 || modPow(a, r, n) !== 1) return null;
  const h = modPow(a, r / 2, n);
  for (const candidate of [gcd(h - 1, n), gcd(h + 1, n)]) {
    if (candidate > 1 && candidate < n) return candidate;
  }
  return null;
}
