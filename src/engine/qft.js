import { applyControlled, applyGate } from './statevector.js';
import { applySwap } from './gates.js';
import { H, phase } from './complex.js';

function assertRegister(state, qubits) {
  if (qubits.length === 0) {
    throw new RangeError('register must hold at least one qubit');
  }
  const seen = new Set();
  qubits.forEach((q) => {
    if (!Number.isInteger(q) || q < 0 || q >= state.n) {
      throw new RangeError(`qubit must be an integer in 0..${state.n - 1}, got ${q}`);
    }
    if (seen.has(q)) throw new RangeError(`register qubits must be distinct, got ${q} twice`);
    seen.add(q);
  });
}

function controlledPhase(state, qubits, k, l, direction) {
  applyControlled(state, phase((direction * Math.PI) / 2 ** (k - l)), qubits[l], qubits[k]);
}

function reverseOrder(state, qubits) {
  const m = qubits.length;
  for (let k = 0; k < Math.floor(m / 2); k += 1) {
    applySwap(state, qubits[k], qubits[m - 1 - k]);
  }
}

export function applyQft(state, qubits) {
  assertRegister(state, qubits);
  for (let k = qubits.length - 1; k >= 0; k -= 1) {
    applyGate(state, H, qubits[k]);
    for (let l = k - 1; l >= 0; l -= 1) controlledPhase(state, qubits, k, l, 1);
  }
  reverseOrder(state, qubits);
  return state;
}

export function applyInverseQft(state, qubits) {
  assertRegister(state, qubits);
  reverseOrder(state, qubits);
  for (let k = 0; k < qubits.length; k += 1) {
    for (let l = 0; l < k; l += 1) controlledPhase(state, qubits, k, l, -1);
    applyGate(state, H, qubits[k]);
  }
  return state;
}
