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
