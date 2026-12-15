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

const MAX_DEFLECTIONS = 10000000;

/**
 * Inverse of rutherfordFractionBeyond: the deflection whose beyond-fraction is u.
 * @param {number} u uniform in (0, 1]
 * @param {number} scale from rutherfordScale
 * @returns {number} radians, in (0, PI]
 */
export function rutherfordAngle(u, scale) {
  if (!(u > 0 && u <= 1)) throw new RangeError(`u must be in (0, 1], got ${u}`);
  assertPositive({ scale });
  return 2 * Math.atan(Math.sqrt(scale / u));
}

/**
 * Deflections drawn from the Rutherford law conditioned to [minAngle, maxAngle]; one draw per index i of the stream.
 * @param {{ at(i: number): number }} stream uniform draws in [0, 1)
 * @param {number} count integer in 0..10 000 000
 * @param {number} minAngle lower bound in radians
 * @param {number} maxAngle upper bound in radians, above minAngle
 * @param {number} scale from rutherfordScale
 * @returns {number[]} radians
 */
export function deflectionsBetween(stream, count, minAngle, maxAngle, scale) {
  if (!Number.isInteger(count) || count < 0 || count > MAX_DEFLECTIONS) {
    throw new RangeError(`count must be an integer in 0..${MAX_DEFLECTIONS}, got ${count}`);
  }
  if (!(minAngle < maxAngle)) throw new RangeError(`minAngle must be below maxAngle, got ${minAngle}, ${maxAngle}`);
  const lo = rutherfordFractionBeyond(maxAngle, scale);
  const hi = rutherfordFractionBeyond(minAngle, scale);
  const angles = [];
  for (let i = 0; i < count; i += 1) {
    angles.push(rutherfordAngle(lo + stream.at(i) * (hi - lo), scale));
  }
  return angles;
}

/**
 * Alphas deflected beyond minAngle among count independent alphas, with their index and deflection.
 * Gaps between hits are geometric with p = rutherfordFractionBeyond(minAngle, scale); each hit is drawn from the
 * Rutherford law conditioned beyond minAngle. Two stream draws per hit and one per gap, so the cost follows the hits.
 * @param {{ at(i: number): number }} stream uniform draws in [0, 1)
 * @param {number} count integer in 0..10 000 000
 * @param {number} minAngle lower bound in radians, in (0, PI)
 * @param {number} scale from rutherfordScale
 * @returns {ReadonlyArray<{ index: number, angle: number }>} indices in [0, count), increasing; angles in radians
 */
export function scatteringsBeyond(stream, count, minAngle, scale) {
  if (!Number.isInteger(count) || count < 0 || count > MAX_DEFLECTIONS) {
    throw new RangeError(`count must be an integer in 0..${MAX_DEFLECTIONS}, got ${count}`);
  }
  const p = rutherfordFractionBeyond(minAngle, scale);
  if (!(p < 1)) throw new RangeError(`minAngle too small: the fraction beyond it is ${p}`);
  const logMiss = Math.log1p(-p);
  const hits = [];
  let index = -1;
  let draw = 0;
  for (;;) {
    index += 1 + Math.floor(Math.log1p(-stream.at(draw)) / logMiss);
    draw += 1;
    if (index >= count) break;
    const angle = rutherfordAngle(p * (1 - stream.at(draw)), scale);
    draw += 1;
    hits.push(Object.freeze({ index, angle }));
  }
  return Object.freeze(hits);
}

/**
 * Compound (Thomson) deflection from a uniform draw: width sqrt(-ln(1 - u)), so that P(angle > phi) = exp(-(phi / width)^2).
 * @param {number} u uniform in [0, 1)
 * @param {number} width Thomson's multiple-scattering width in radians
 * @returns {number} radians
 */
export function thomsonAngle(u, width) {
  if (!(u >= 0 && u < 1)) throw new RangeError(`u must be in [0, 1), got ${u}`);
  assertPositive({ width });
  return width * Math.sqrt(-Math.log1p(-u));
}
