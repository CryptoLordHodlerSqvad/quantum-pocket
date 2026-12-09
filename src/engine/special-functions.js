const MAX_FACTORIAL = 170;

/**
 * Generalized Laguerre polynomial L_k^alpha(x), three-term recurrence.
 * @param {number} k non-negative integer degree
 * @param {number} alpha
 * @param {number} x
 * @returns {number}
 */
export function laguerre(k, alpha, x) {
  if (k === 0) return 1;
  let prev = 1;
  let curr = 1 + alpha - x;
  for (let j = 1; j < k; j += 1) {
    const next = ((2 * j + 1 + alpha - x) * curr - (j + alpha) * prev) / (j + 1);
    prev = curr;
    curr = next;
  }
  return curr;
}

/**
 * Associated Legendre polynomial P_l^m(x) with the Condon-Shortley phase.
 * @param {number} l integer degree
 * @param {number} m integer order, 0 <= m <= l
 * @param {number} x in [-1, 1]
 * @returns {number}
 */
export function legendre(l, m, x) {
  const root = Math.sqrt(1 - x * x);
  let pmm = 1;
  for (let i = 1; i <= m; i += 1) pmm *= -(2 * i - 1) * root;
  if (l === m) return pmm;
  let prev = pmm;
  let curr = x * (2 * m + 1) * pmm;
  for (let ll = m + 2; ll <= l; ll += 1) {
    const next = (x * (2 * ll - 1) * curr - (ll + m - 1) * prev) / (ll - m);
    prev = curr;
    curr = next;
  }
  return curr;
}

/**
 * Factorial n! for integers 0 <= n <= 170.
 * @param {number} n
 * @returns {number}
 */
export function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > MAX_FACTORIAL) {
    throw new RangeError(`factorial needs an integer in 0..${MAX_FACTORIAL}, got ${n}`);
  }
  let product = 1;
  for (let i = 2; i <= n; i += 1) product *= i;
  return product;
}
