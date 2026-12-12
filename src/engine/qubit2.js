import { applyControlled, applyGate, basisProbabilities, createState } from './statevector.js';
import { H, X } from './complex.js';
import { basisRotation, copyState, measureAt } from './qubit.js';

function assertPair(state) {
  if (state.n !== 2) throw new RangeError(`state must have 2 qubits, got ${state.n}`);
}

function assertAngle(theta) {
  if (!Number.isFinite(theta)) throw new RangeError(`angle must be finite, got ${theta}`);
}

function checkedCopy(state, a, b) {
  assertPair(state);
  assertAngle(a);
  assertAngle(b);
  return copyState(state);
}

function sign(passed) {
  return passed === 1 ? 1 : -1;
}

/** Photon pair of the calcium cascade, (|HH> + |VV>) / sqrt 2: qubit 0 is side A, qubit 1 side B. */
export function bellPair() {
  const state = createState(2);
  applyGate(state, H, 0);
  return applyControlled(state, X, 0, 1);
}

/** Joint probabilities with polarizers at angles a (side A) and b (side B); bit 0 of each word = passes. */
export function jointProbabilities(state, a, b) {
  const copy = checkedCopy(state, a, b);
  applyGate(copy, basisRotation(-a), 0);
  applyGate(copy, basisRotation(-b), 1);
  const [passPass, blockPass, passBlock, blockBlock] = basisProbabilities(copy);
  return Object.freeze({ passPass, blockPass, passBlock, blockBlock });
}

/** Correlation E(a, b) = P(same) - P(different) = cos 2(a - b) for the pair state. */
export function correlation(state, a, b) {
  const p = jointProbabilities(state, a, b);
  return p.passPass + p.blockBlock - p.passBlock - p.blockPass;
}

/** One pair measured on a copy: side A then side B, each +1 when it passed and -1 when it was blocked. */
export function measurePair(state, a, b, uA, uB) {
  const copy = checkedCopy(state, a, b);
  const resultA = measureAt(copy, 0, a, uA);
  const resultB = measureAt(copy, 1, b, uB);
  return Object.freeze({ a: sign(resultA), b: sign(resultB) });
}
