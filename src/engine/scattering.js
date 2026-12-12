import {
  ELEMENTARY_CHARGE,
  FINE_STRUCTURE_CONSTANT,
  PLANCK_CONSTANT,
  SPEED_OF_LIGHT,
} from './constants.js';

/** k e^2 = alpha hbar c in MeV fm, about 1.44 (Coulomb constant in nuclear units). */
export const COULOMB_MEV_FM =
  (FINE_STRUCTURE_CONSTANT * PLANCK_CONSTANT * SPEED_OF_LIGHT) / (2 * Math.PI) / ELEMENTARY_CHARGE * 1e9;

function assertPositive(values) {
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite, got ${value}`);
    if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
  }
}

function assertAngle(angle) {
  if (!Number.isFinite(angle) || angle <= 0 || angle > Math.PI) {
    throw new RangeError(`angle must be in (0, PI] radians, got ${angle}`);
  }
}

/**
 * Head-on closest approach b = z Z k e^2 / E in centimetres (Rutherford 1911, p. 674).
 * @param {number} z projectile charge in units of e
 * @param {number} Z nuclear charge in units of e
 * @param {number} energyMeV projectile kinetic energy in MeV
 * @returns {number} cm
 */
export function collisionDiameter(z, Z, energyMeV) {
  assertPositive({ z, Z, energyMeV });
  return ((z * Z * COULOMB_MEV_FM) / energyMeV) * 1e-13;
}

/**
 * Dimensionless scale (pi/4) n t b^2 of the Rutherford fraction, with n in cm^-3, t and b in cm.
 * @param {{ atomsPerCm3: number, thickness: number, collisionDiameter: number }} foil
 * @returns {number}
 */
export function rutherfordScale({ atomsPerCm3, thickness, collisionDiameter }) {
  assertPositive({ atomsPerCm3, thickness, collisionDiameter });
  return (Math.PI / 4) * atomsPerCm3 * thickness * collisionDiameter ** 2;
}

/**
 * Fraction of alphas deflected by more than the angle: scale cot^2(angle / 2).
 * @param {number} angle deflection in radians, in (0, PI]
 * @param {number} scale from rutherfordScale
 * @returns {number}
 */
export function rutherfordFractionBeyond(angle, scale) {
  assertAngle(angle);
  assertPositive({ scale });
  return scale / Math.tan(angle / 2) ** 2;
}

/**
 * Rutherford differential rate per steradian per incident alpha.
 * @param {number} angle deflection in radians, in (0, PI]
 * @param {{ atomsPerCm3: number, thickness: number, collisionDiameter: number }} foil
 * @returns {number} per steradian
 */
export function rutherfordPerSolidAngle(angle, { atomsPerCm3, thickness, collisionDiameter }) {
  assertAngle(angle);
  assertPositive({ atomsPerCm3, thickness, collisionDiameter });
  return (atomsPerCm3 * thickness * (collisionDiameter / 4) ** 2) / Math.sin(angle / 2) ** 4;
}

/**
 * Base-10 logarithm of Thomson's Gaussian fraction exp(-(angle / width)^2) beyond the angle.
 * The fraction itself underflows to zero as a plain number beyond about 27 widths, so only the logarithm exists.
 * @param {number} angle deflection in radians, in (0, PI]
 * @param {number} width Thomson's multiple-scattering width in radians
 * @returns {number}
 */
export function thomsonLog10FractionBeyond(angle, width) {
  assertAngle(angle);
  assertPositive({ width });
  return -((angle / width) ** 2) * Math.LOG10E;
}

/**
 * Base-10 logarithm of the Rutherford fraction over the Thomson fraction at the same angle.
 * @param {number} angle deflection in radians, in (0, PI]
 * @param {number} scale from rutherfordScale
 * @param {number} width Thomson's multiple-scattering width in radians
 * @returns {number}
 */
export function log10RutherfordOverThomson(angle, scale, width) {
  return Math.log10(rutherfordFractionBeyond(angle, scale)) - thomsonLog10FractionBeyond(angle, width);
}
