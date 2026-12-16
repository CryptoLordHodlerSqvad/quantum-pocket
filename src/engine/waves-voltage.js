import { ELECTRON_MASS, ELEMENTARY_CHARGE, PLANCK_CONSTANT } from './constants.js';

function assertPositive(values) {
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite, got ${value}`);
    if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
  }
}

const VOLT_TIMES_SQUARE_METRE = (PLANCK_CONSTANT ** 2) / (2 * ELECTRON_MASS * ELEMENTARY_CHARGE);

/**
 * Accelerating voltage at which the plane-grating first-order beam falls at a colatitude: h^2 / (2 m e (d sin theta)^2).
 * @param {number} colatitude radians, strictly between 0 and PI/2, measured from the incident beam
 * @param {number} spacing row spacing in metres, > 0
 * @returns {number} volts
 */
export function gratingVoltage(colatitude, spacing) {
  if (!(colatitude > 0 && colatitude < Math.PI / 2)) {
    throw new RangeError(`colatitude must be in (0, PI/2), got ${colatitude}`);
  }
  assertPositive({ spacing });
  return VOLT_TIMES_SQUARE_METRE / (spacing * Math.sin(colatitude)) ** 2;
}

/**
 * Outside voltage at which the layers parallel to the face scatter the back-scattered beam of the row spacing
 * in phase, at normal incidence, with an inner potential: h^2 / (2 m e) (k_in / 2 pi)^2 - V0, where
 * k_in / 2 pi = (q^2 + g^2) / (2 q), q = order / layerSpacing and g = 1 / rowSpacing.
 * @param {number} order layer order in thirds of the stacking, > 0 (8 / 3 is passed as 8)
 * @param {number} rowSpacing row spacing in metres, > 0
 * @param {number} layerSpacing layer spacing in metres, > 0
 * @param {number} innerPotential inner potential of the crystal in volts, finite and >= 0
 * @returns {number} volts, not necessarily positive
 */
export function layerResonanceVoltage(order, rowSpacing, layerSpacing, innerPotential) {
  assertPositive({ order, rowSpacing, layerSpacing });
  if (!(Number.isFinite(innerPotential) && innerPotential >= 0)) {
    throw new RangeError(`innerPotential must be finite and >= 0, got ${innerPotential}`);
  }
  const q = order / layerSpacing;
  const g = 1 / rowSpacing;
  const kOverTwoPi = (q * q + g * g) / (2 * q);
  return VOLT_TIMES_SQUARE_METRE * kOverTwoPi ** 2 - innerPotential;
}
