import { ELECTRON_MASS, PLANCK_CONSTANT, SPEED_OF_LIGHT } from './constants.js';

function assertFinite(...values) {
  for (const v of values) {
    if (!Number.isFinite(v)) throw new RangeError(`expected a finite number, got ${v}`);
  }
}

function assertPositive(name, value) {
  assertFinite(value);
  if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
}

/**
 * Compton wavelength h / (m c) in metres: the scale of the shift (Compton 1923).
 * @param {number} [mass] particle mass in kilograms, the electron by default
 * @returns {number}
 */
export function comptonWavelength(mass = ELECTRON_MASS) {
  assertPositive('mass', mass);
  return PLANCK_CONSTANT / (mass * SPEED_OF_LIGHT);
}

/**
 * Compton shift (h / m c)(1 - cos theta) in metres, for a photon scattered by angle theta.
 * A mass of a whole atom gives a shift too small to see.
 * @param {number} angle scattering angle in radians
 * @param {number} [mass] scatterer mass in kilograms, the electron by default
 * @returns {number}
 */
export function comptonShift(angle, mass = ELECTRON_MASS) {
  assertFinite(angle);
  return comptonWavelength(mass) * (1 - Math.cos(angle));
}

/**
 * Wavelength of the scattered photon in metres.
 * @param {number} wavelength incident wavelength in metres
 * @param {number} angle scattering angle in radians
 * @param {number} [mass] scatterer mass in kilograms, the electron by default
 * @returns {number}
 */
export function scatteredWavelength(wavelength, angle, mass = ELECTRON_MASS) {
  assertPositive('wavelength', wavelength);
  return wavelength + comptonShift(angle, mass);
}
