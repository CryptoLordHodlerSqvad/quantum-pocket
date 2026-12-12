import { ELECTRON_MASS, ELEMENTARY_CHARGE, PLANCK_CONSTANT } from './constants.js';

function assertPositive(values) {
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite, got ${value}`);
    if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
  }
}

/**
 * Non-relativistic de Broglie wavelength of an electron accelerated through the voltage: h / sqrt(2 m e V).
 * @param {number} voltage accelerating potential in volts, > 0
 * @returns {number} metres
 */
export function deBroglieWavelength(voltage) {
  assertPositive({ voltage });
  return PLANCK_CONSTANT / Math.sqrt(2 * ELECTRON_MASS * ELEMENTARY_CHARGE * voltage);
}

/**
 * Voltage at which the de Broglie wavelength equals the crystal spacing: the first-order beam appears above it.
 * @param {number} spacing lattice spacing in metres, > 0
 * @returns {number} volts
 */
export function firstOrderThreshold(spacing) {
  assertPositive({ spacing });
  return PLANCK_CONSTANT ** 2 / (2 * ELECTRON_MASS * ELEMENTARY_CHARGE * spacing ** 2);
}

/**
 * Colatitude of the first-order beam from the incident beam: arcsin(lambda / d) (Bragg-type grating, normal incidence).
 * @param {number} voltage accelerating potential in volts, > 0
 * @param {number} spacing lattice spacing in metres, > 0
 * @returns {number | null} radians, or null when the wavelength exceeds the spacing (no first-order beam)
 */
export function crystalPeakColatitude(voltage, spacing) {
  assertPositive({ voltage, spacing });
  const ratio = deBroglieWavelength(voltage) / spacing;
  return ratio > 1 ? null : Math.asin(ratio);
}
