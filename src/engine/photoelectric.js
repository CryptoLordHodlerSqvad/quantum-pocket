import { ELEMENTARY_CHARGE, PLANCK_CONSTANT } from './constants.js';

export const PLANCK_OVER_CHARGE = PLANCK_CONSTANT / ELEMENTARY_CHARGE;

const MAX_EXPECTED_EVENTS = 100000;
const THRESHOLD_RELATIVE_TOLERANCE = 1e-12;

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
  if (Math.abs(kinetic) <= THRESHOLD_RELATIVE_TOLERANCE * workFunctionEv) return 0;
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

function assertEmission(rate, duration) {
  assertFinite(rate, duration);
  if (rate < 0 || duration < 0) throw new RangeError(`rate and duration must be >= 0, got ${rate}, ${duration}`);
  if (rate * duration > MAX_EXPECTED_EVENTS) {
    throw new RangeError(`expected events ${rate * duration} exceed ${MAX_EXPECTED_EVENTS}`);
  }
}

/**
 * Instants of a Poisson process at constant rate, in seconds, in [0, duration), increasing.
 * Each gap is -ln(1 - u) / rate with u the uniform draw of the stream at index i.
 * @param {{ at(i: number): number }} stream uniform draws in [0, 1)
 * @param {number} rate events per second, 0 for none
 * @param {number} duration window in seconds
 * @returns {number[]}
 */
export function emissionTimes(stream, rate, duration) {
  assertEmission(rate, duration);
  const times = [];
  let t = 0;
  for (let i = 0; rate > 0; i += 1) {
    t += -Math.log1p(-stream.at(i)) / rate;
    if (t >= duration) break;
    times.push(t);
  }
  return times;
}
