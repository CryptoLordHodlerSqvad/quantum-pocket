const MAX_FACTORIAL = 170;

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

export function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > MAX_FACTORIAL) {
    throw new RangeError(`factorial needs an integer in 0..${MAX_FACTORIAL}, got ${n}`);
  }
  let product = 1;
  for (let i = 2; i <= n; i += 1) product *= i;
  return product;
}

const LANCZOS_G = 7;
const LANCZOS_COEFFICIENTS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
];

/**
 * Natural logarithm of the gamma function, Lanczos approximation (g = 7), for x >= 1/2.
 * @param {number} x
 * @returns {number}
 */
export function logGamma(x) {
  if (!(x >= 0.5)) throw new RangeError(`logGamma needs x >= 1/2, got ${x}`);
  const z = x - 1;
  let sum = LANCZOS_COEFFICIENTS[0];
  for (let i = 1; i < LANCZOS_COEFFICIENTS.length; i += 1) sum += LANCZOS_COEFFICIENTS[i] / (z + i);
  const t = z + LANCZOS_G + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(sum);
}
