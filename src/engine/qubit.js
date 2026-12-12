import { applyGate, measure, probability } from './statevector.js';
import { rotationY } from './complex.js';

// |0> = horizontal polarization or spin +z, |1> = vertical or -z; theta is a polarizer axis; for spin the magnet axis is at 2*theta (#15).
export const AXIS = Object.freeze({ z: 0, x: Math.PI / 4 });

export function basisRotation(theta) {
  return rotationY(2 * theta);
}

export function copyState(state) {
  return { n: state.n, amps: Float64Array.from(state.amps) };
}

export function passProbability(state, qubit, theta) {
  const copy = copyState(state);
  applyGate(copy, basisRotation(-theta), qubit);
  return probability(copy, qubit, 0);
}

export function measureAt(state, qubit, theta, u) {
  applyGate(state, basisRotation(-theta), qubit);
  const outcome = measure(state, qubit, u);
  applyGate(state, basisRotation(theta), qubit);
  return 1 - outcome;
}
