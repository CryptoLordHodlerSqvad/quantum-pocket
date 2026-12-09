import { applyGate, measure, probability } from './statevector.js';
import { rotationY } from './complex.js';

/**
 * Single-qubit views of polarization and spin. |0> is horizontal polarization or
 * spin +z; |1> is vertical polarization or spin -z. An angle theta is a polarizer
 * axis, or a Stern-Gerlach axis when given as AXIS.
 */

export const AXIS = Object.freeze({ z: 0, x: Math.PI / 4 });

/** Rotation that maps |0> to cos(theta)|0> + sin(theta)|1>. */
export function basisRotation(theta) {
  return rotationY(2 * theta);
}

function copyState(state) {
  return { n: state.n, amps: Float64Array.from(state.amps) };
}

/** Probability that the qubit is found in the state at angle theta. */
export function passProbability(state, qubit, theta) {
  const copy = copyState(state);
  applyGate(copy, basisRotation(-theta), qubit);
  return probability(copy, qubit, 0);
}

/** Measures the qubit along angle theta: 1 if it passes, 0 if it is blocked. */
export function measureAt(state, qubit, theta, u) {
  applyGate(state, basisRotation(-theta), qubit);
  const outcome = measure(state, qubit, u);
  applyGate(state, basisRotation(theta), qubit);
  return 1 - outcome;
}
