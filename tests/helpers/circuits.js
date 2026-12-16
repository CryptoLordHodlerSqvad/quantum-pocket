import { H, X } from '../../src/engine/complex.js';
import { applyPermutation } from '../../src/engine/gates.js';
import { applyGate, basisProbabilities } from '../../src/engine/statevector.js';

export function hadamardAll(state, qubits) {
  qubits.forEach((qubit) => applyGate(state, H, qubit));
  return state;
}

export function prepareMinus(state, qubit) {
  applyGate(state, X, qubit);
  return applyGate(state, H, qubit);
}

/** Applies (x, b) -> (x, b XOR f(x)) with the input on qubits 0..n-1 and the ancilla on qubit n. */
export function oracle(state, n, f) {
  const inputMask = 2 ** n - 1;
  const ancillaBit = 2 ** n;
  return applyPermutation(state, (i) => {
    const x = i & inputMask;
    const b = (i >> n) & 1;
    return x + ancillaBit * (b ^ f(x));
  });
}

export function inputProbability(state, n, x) {
  const inputMask = 2 ** n - 1;
  return basisProbabilities(state).reduce(
    (sum, p, i) => ((i & inputMask) === x ? sum + p : sum),
    0,
  );
}
