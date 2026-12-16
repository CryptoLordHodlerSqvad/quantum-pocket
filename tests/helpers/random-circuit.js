import { applyControlled, applyGate } from '../../src/engine/statevector.js';
import { rotationY, phase, Z } from '../../src/engine/complex.js';

// One layer of the random circuit: random rotationY and phase on every qubit,
// then CZ on pairs (q, q + 1) starting at parity `layer % 2`.
export function randomLayer(state, layer, next) {
  for (let q = 0; q < state.n; q += 1) {
    applyGate(state, rotationY(Math.PI * next()), q);
    applyGate(state, phase(2 * Math.PI * next()), q);
  }
  for (let q = layer % 2; q + 1 < state.n; q += 2) {
    applyControlled(state, Z, q, q + 1);
  }
  return state;
}
