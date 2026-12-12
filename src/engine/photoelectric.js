import { ELEMENTARY_CHARGE, PLANCK_CONSTANT } from './constants.js';

export const PLANCK_OVER_CHARGE = PLANCK_CONSTANT / ELEMENTARY_CHARGE;

function assertFinite(...values) {
  for (const v of values) {
    if (!Number.isFinite(v)) throw new RangeError(`expected a finite number, got ${v}`);
  }
}

function assertWorkFunction(workFunctionEv) {
  assertFinite(workFunctionEv);
  if (workFunctionEv < 0) throw new RangeError(`work function must be >= 0, got ${workFunctionEv}`);
}

function assertFrequency(frequency) {
  assertFinite(frequency);
  if (frequency <= 0) throw new RangeError(`frequency must be > 0, got ${frequency}`);
}

/**
 * Threshold frequency in hertz below which no electron leaves the metal (Einstein 1905).
 * @param {number} workFunctionEv work function in electronvolts
 * @returns {number}
 */
export function thresholdFrequency(workFunctionEv) {
  assertWorkFunction(workFunctionEv);
  return (workFunctionEv * ELEMENTARY_CHARGE) / PLANCK_CONSTANT;
}

/**
 * Largest kinetic energy of an emitted electron, h nu - W, in electronvolts.
 * @param {number} frequency in hertz
 * @param {number} workFunctionEv work function in electronvolts
 * @returns {number | null} null when the light is below the threshold
 */
export function maxKineticEnergy(frequency, workFunctionEv) {
  assertFrequency(frequency);
  assertWorkFunction(workFunctionEv);
  const kinetic = frequency * PLANCK_OVER_CHARGE - workFunctionEv;
  return kinetic < 0 ? null : kinetic;
}

/**
 * Stopping potential V0 = K_max / e in volts, the quantity Millikan measured (1916).
 * @param {number} frequency in hertz
 * @param {number} workFunctionEv work function in electronvolts
 * @returns {number | null} null when the light is below the threshold
 */
export function stoppingPotential(frequency, workFunctionEv) {
  return maxKineticEnergy(frequency, workFunctionEv);
}
