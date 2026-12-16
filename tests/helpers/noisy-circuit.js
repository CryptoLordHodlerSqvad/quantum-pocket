import { applyControlled, applyGate } from '../../src/engine/statevector.js';
import { rotationY, phase, Z } from '../../src/engine/complex.js';
import { applyChannel, applyTwoQubitChannel, depolarizing } from '../../src/engine/noise.js';

// Same gates, in the same order and with the same angle draws, as randomLayer.
// Each single-qubit gate is followed by a depolarizing channel of strength e,
// each CZ by a two-qubit depolarizing channel; error uniforms come from nextError.
export function noisyLayer(state, layer, next, e, nextError) {
  const channel = depolarizing(e);
  for (let q = 0; q < state.n; q += 1) {
    applyGate(state, rotationY(Math.PI * next()), q);
    applyChannel(state, q, channel, nextError());
    applyGate(state, phase(2 * Math.PI * next()), q);
    applyChannel(state, q, channel, nextError());
  }
  for (let q = layer % 2; q + 1 < state.n; q += 2) {
    applyControlled(state, Z, q, q + 1);
    applyTwoQubitChannel(state, q, q + 1, e, nextError(), nextError());
  }
  return state;
}

export function countGates(n, layers) {
  let czPairs = 0;
  for (let layer = 0; layer < layers; layer += 1) {
    for (let q = layer % 2; q + 1 < n; q += 2) czPairs += 1;
  }
  return layers * 2 * n + czPairs;
}
