import { factorial, legendre } from './special-functions.js';

// Real orbitals: m is the index of the real orbital, not the eigenvalue of L_z (#18).
export const ORBITAL_KIND = 'real';

function normalization(l, k) {
  return Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (factorial(l - k) / factorial(l + k)));
}

export function realHarmonic(l, m, cosTheta, phi) {
  if (!Number.isInteger(l) || l < 0 || !Number.isInteger(m) || Math.abs(m) > l) {
    throw new RangeError(`need an integer m with |m| <= l, got l=${l} m=${m}`);
  }
  const k = Math.abs(m);
  const base = normalization(l, k) * legendre(l, k, cosTheta);
  if (m === 0) return base;
  const sign = k % 2 === 0 ? 1 : -1;
  const angular = m > 0 ? Math.cos(k * phi) : Math.sin(k * phi);
  return Math.SQRT2 * sign * base * angular;
}

export function harmonicBound(l) {
  return (2 * l + 1) / (4 * Math.PI);
}
