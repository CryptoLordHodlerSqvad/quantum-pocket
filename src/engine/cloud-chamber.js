import { ELECTRON_MASS, ELEMENTARY_CHARGE, PROTON_ELECTRON_MASS_RATIO, SPEED_OF_LIGHT } from './constants.js';

/**
 * Classical (relativistic) track of a charged particle in a cloud chamber, the physics of chapter 9.
 * Momenta are in MeV/c, energies in MeV, fields in gauss, radii in cm.
 */

export const RIGIDITY_CM_GAUSS_PER_MEV = 1e12 / SPEED_OF_LIGHT;
export const ELECTRON_REST_ENERGY_MEV = (ELECTRON_MASS * SPEED_OF_LIGHT ** 2) / ELEMENTARY_CHARGE / 1e6;
export const PROTON_REST_ENERGY_MEV = ELECTRON_REST_ENERGY_MEV * PROTON_ELECTRON_MASS_RATIO;

function assertFinite(...values) {
  for (const v of values) {
    if (!Number.isFinite(v)) throw new RangeError(`expected a finite number, got ${v}`);
  }
}

function assertPositive(...values) {
  assertFinite(...values);
  for (const v of values) {
    if (v <= 0) throw new RangeError(`expected a value > 0, got ${v}`);
  }
}

function assertNonNegative(value) {
  assertFinite(value);
  if (value < 0) throw new RangeError(`expected a value >= 0, got ${value}`);
}

/**
 * Relativistic momentum from kinetic energy, pc = sqrt(T^2 + 2 T mc^2), in MeV/c.
 * @param {number} kinetic kinetic energy in MeV, 0 or more
 * @param {number} restEnergy rest energy mc^2 in MeV
 * @returns {number}
 */
export function momentumFromKinetic(kinetic, restEnergy) {
  assertNonNegative(kinetic);
  assertPositive(restEnergy);
  return Math.sqrt(kinetic ** 2 + 2 * kinetic * restEnergy);
}

/**
 * Kinetic energy from relativistic momentum, T = sqrt(p^2 + m^2) - m, in MeV.
 * @param {number} momentum in MeV/c
 * @param {number} restEnergy rest energy mc^2 in MeV
 * @returns {number}
 */
export function kineticFromMomentum(momentum, restEnergy) {
  assertPositive(restEnergy);
  assertNonNegative(momentum);
  return Math.hypot(momentum, restEnergy) - restEnergy;
}

/**
 * Track radius in a uniform field, r = p / (eB) written in cm, gauss and MeV/c (Anderson 1933).
 * @param {number} momentum in MeV/c
 * @param {number} fieldGauss magnetic field in gauss
 * @returns {number} radius in cm
 */
export function trackRadiusCm(momentum, fieldGauss) {
  assertPositive(momentum, fieldGauss);
  return (RIGIDITY_CM_GAUSS_PER_MEV * momentum) / fieldGauss;
}

/**
 * Momentum from the measured rigidity H rho, p = H rho / K, in MeV/c.
 * @param {number} hRhoGaussCm rigidity in gauss cm
 * @returns {number} momentum in MeV/c
 */
export function momentumFromRigidity(hRhoGaussCm) {
  assertPositive(hRhoGaussCm);
  return hRhoGaussCm / RIGIDITY_CM_GAUSS_PER_MEV;
}
