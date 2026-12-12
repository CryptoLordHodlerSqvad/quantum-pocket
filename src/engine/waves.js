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

export const FWHM_TO_SIGMA = 1 / (2 * Math.sqrt(2 * Math.LN2));

function assertCollectorInputs(colatitude, voltage, model) {
  if (!(colatitude >= 0 && colatitude <= Math.PI / 2)) {
    throw new RangeError(`colatitude must be in [0, PI/2], got ${colatitude}`);
  }
  if (!Number.isFinite(model.peakToBackground) || model.peakToBackground < 1) {
    throw new RangeError(`peakToBackground must be finite and >= 1, got ${model.peakToBackground}`);
  }
  assertPositive({
    voltage,
    spacing: model.spacing,
    peakWidth: model.peakWidth,
    centerVoltage: model.centerVoltage,
    sigmaVoltage: model.sigmaVoltage,
  });
}

/**
 * Relative collector current of a crystal bench: a cos(colatitude) background plus a Gaussian beam at the
 * first-order peak, weighted in voltage by a Gaussian envelope. A game model: every number comes in through `model`.
 * @param {number} colatitude radians in [0, PI/2], measured from the incident beam
 * @param {number} voltage accelerating potential in volts, > 0
 * @param {{ spacing: number, peakWidth: number, centerVoltage: number, sigmaVoltage: number, peakToBackground: number }} model
 *   spacing in metres, peakWidth as full width at half maximum in radians, voltages in volts, peakToBackground >= 1
 * @returns {number} relative current
 */
export function collectorCurve(colatitude, voltage, model) {
  assertCollectorInputs(colatitude, voltage, model);
  const background = Math.cos(colatitude);
  const peakAngle = crystalPeakColatitude(voltage, model.spacing);
  if (peakAngle === null) return background;
  const envelope = Math.exp(-((voltage - model.centerVoltage) ** 2) / (2 * model.sigmaVoltage ** 2));
  const shape = Math.exp(-((colatitude - peakAngle) ** 2) / (2 * (model.peakWidth * FWHM_TO_SIGMA) ** 2));
  return background + (model.peakToBackground - 1) * Math.cos(peakAngle) * envelope * shape;
}
