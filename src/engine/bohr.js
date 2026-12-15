import { BOHR_RADIUS_PM, FINE_STRUCTURE_CONSTANT, SPEED_OF_LIGHT } from './constants.js';
import { lengthUnitPm } from './hydrogen.js';

const PM = 1e-12;

function assertPositive(name, value) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number > 0, got ${value}`);
  }
}

function assertPrincipalNumber(n) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`n must be an integer >= 1, got ${n}`);
  }
}

function assertTime(t) {
  if (!Number.isFinite(t) || t < 0) {
    throw new RangeError(`t must be a finite number >= 0, got ${t}`);
  }
}

/** Classical electron radius r_e = alpha^2 a0 in picometres (the classical fall, computed today with Larmor's 1897 power formula, starts from a0). */
export const CLASSICAL_ELECTRON_RADIUS_PM = FINE_STRUCTURE_CONSTANT ** 2 * BOHR_RADIUS_PM;

/**
 * Radius of the Bohr orbit n in picometres: n^2 times the length unit a0 / (Z mu).
 * @param {number} n principal quantum number, an integer >= 1
 * @param {{Z?: number, mu?: number}} [options] nuclear charge and reduced mass ratio
 * @returns {number}
 */
export function orbitRadiusPm(n, { Z = 1, mu = 1 } = {}) {
  assertPrincipalNumber(n);
  assertPositive('Z', Z);
  assertPositive('mu', mu);
  return n * n * lengthUnitPm({ Z, mu });
}

/**
 * Speed of the electron on the Bohr orbit n in metres per second: alpha c Z / n.
 * @param {number} n principal quantum number, an integer >= 1
 * @param {{Z?: number}} [options] nuclear charge
 * @returns {number}
 */
export function orbitSpeed(n, { Z = 1 } = {}) {
  assertPrincipalNumber(n);
  assertPositive('Z', Z);
  return (FINE_STRUCTURE_CONSTANT * SPEED_OF_LIGHT * Z) / n;
}

/**
 * Time in seconds for a circular orbit to fall into the nucleus by radiating (Larmor):
 * r(t)^3 = r0^3 - 4 r_e^2 c t.
 * @param {number} [r0Pm] starting radius in picometres, a0 by default
 * @returns {number}
 */
export function spiralFallTime(r0Pm = BOHR_RADIUS_PM) {
  assertPositive('r0Pm', r0Pm);
  const r0 = r0Pm * PM;
  const re = CLASSICAL_ELECTRON_RADIUS_PM * PM;
  return (r0 ** 3) / (4 * re ** 2 * SPEED_OF_LIGHT);
}

/**
 * Radius of the classically falling orbit at time t, in picometres; 0 once it has fallen.
 * @param {number} t time in seconds since the start of the fall
 * @param {number} [r0Pm] starting radius in picometres, a0 by default
 * @returns {number}
 */
export function spiralRadiusPm(t, r0Pm = BOHR_RADIUS_PM) {
  assertTime(t);
  const fallTime = spiralFallTime(r0Pm);
  if (t >= fallTime) return 0;
  return r0Pm * Math.cbrt(1 - t / fallTime);
}
