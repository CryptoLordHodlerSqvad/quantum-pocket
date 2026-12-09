import { factorial, legendre } from './special-functions.js';

/**
 * Basis of the angular functions: real orbitals, where the index m labels the real
 * orbital and is not the eigenvalue of L_z (a real m != 0 mixes +|m| and -|m|).
 */
export const ORBITAL_KIND = 'real';

function normalization(l, k) {
  return Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (factorial(l - k) / factorial(l + k)));
}

/**
 * Real spherical harmonic Y_lm(theta, phi) with the Condon-Shortley phase folded in.
 * With this convention p_x (m = 1) is positive on +x and p_y (m = -1) on +y.
 * @param {number} l degree, integer >= 0
 * @param {number} m integer order, -l <= m <= l
 * @param {number} cosTheta in [-1, 1]
 * @param {number} phi azimuth in radians
 * @returns {number}
 */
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

/**
 * Upper bound of realHarmonic(l, m, ...)^2 over every m and direction (Unsöld's theorem).
 * @param {number} l
 * @returns {number}
 */
export function harmonicBound(l) {
  return (2 * l + 1) / (4 * Math.PI);
}
