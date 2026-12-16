import { abs2, add, complex, conj, mul } from './complex.js';

const MIN_QUBITS = 1;
export const MAX_QUBITS = 16;
export const GAME_MAX_QUBITS = 12;

function assertQubit(state, qubit) {
  if (!Number.isInteger(qubit) || qubit < 0 || qubit >= state.n) {
    throw new RangeError(`qubit must be an integer in 0..${state.n - 1}, got ${qubit}`);
  }
}

export function createState(n) {
  if (!Number.isInteger(n) || n < MIN_QUBITS || n > MAX_QUBITS) {
    throw new RangeError(`n must be an integer in ${MIN_QUBITS}..${MAX_QUBITS}, got ${n}`);
  }
  const amps = new Float64Array(2 * 2 ** n);
  amps[0] = 1;
  return { n, amps };
}

export function stateMemory(n) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`n must be a positive integer, got ${n}`);
  }
  return Object.freeze({ bytes: 16 * 2 ** n, formula: n > MAX_QUBITS });
}

function readAmp(amps, i) {
  return complex(amps[2 * i], amps[2 * i + 1]);
}

function writeAmp(amps, i, a) {
  amps[2 * i] = a.re;
  amps[2 * i + 1] = a.im;
}

function applyPairs(state, gate, target, isActive) {
  const { amps } = state;
  const bit = 1 << target;
  const dim = 2 ** state.n;
  const [g00, g01, g10, g11] = [0, 1, 2, 3].map((k) => complex(gate.re[k], gate.im[k]));
  for (let i = 0; i < dim; i += 1) {
    if (i & bit || !isActive(i)) continue;
    const j = i | bit;
    const a0 = readAmp(amps, i);
    const a1 = readAmp(amps, j);
    writeAmp(amps, i, add(mul(g00, a0), mul(g01, a1)));
    writeAmp(amps, j, add(mul(g10, a0), mul(g11, a1)));
  }
  return state;
}

export function applyGate(state, gate, target) {
  assertQubit(state, target);
  return applyPairs(state, gate, target, () => true);
}

export function applyControlled(state, gate, control, target) {
  assertQubit(state, control);
  assertQubit(state, target);
  if (control === target) {
    throw new RangeError(`control and target must differ, got ${control}`);
  }
  const controlBit = 1 << control;
  return applyPairs(state, gate, target, (i) => (i & controlBit) !== 0);
}

export function basisProbabilities(state) {
  const dim = 2 ** state.n;
  const probs = new Float64Array(dim);
  for (let i = 0; i < dim; i += 1) probs[i] = abs2(readAmp(state.amps, i));
  return probs;
}

export function probability(state, qubit, outcome) {
  assertQubit(state, qubit);
  const probs = basisProbabilities(state);
  let sum = 0;
  for (let i = 0; i < probs.length; i += 1) {
    if (((i >> qubit) & 1) === outcome) sum += probs[i];
  }
  return sum;
}

export function norm(state) {
  return basisProbabilities(state).reduce((sum, p) => sum + p, 0);
}

export function measure(state, qubit, u) {
  const p1 = probability(state, qubit, 1);
  let outcome = u < p1 ? 1 : 0;
  if (!(probability(state, qubit, outcome) > 0)) outcome = 1 - outcome;
  const scale = 1 / Math.sqrt(probability(state, qubit, outcome));
  const { amps } = state;
  const bit = 1 << qubit;
  for (let i = 0; i < 2 ** state.n; i += 1) {
    if (((i & bit) !== 0) !== (outcome === 1)) {
      amps[2 * i] = 0;
      amps[2 * i + 1] = 0;
    } else {
      amps[2 * i] *= scale;
      amps[2 * i + 1] *= scale;
    }
  }
  return outcome;
}

export function reducedDensityMatrix(state, qubit) {
  assertQubit(state, qubit);
  const re = [0, 0, 0, 0];
  const im = [0, 0, 0, 0];
  const bit = 1 << qubit;
  for (let i = 0; i < 2 ** state.n; i += 1) {
    if (i & bit) continue;
    const a0 = readAmp(state.amps, i);
    const a1 = readAmp(state.amps, i | bit);
    const terms = [mul(a0, conj(a0)), mul(a0, conj(a1)), mul(a1, conj(a0)), mul(a1, conj(a1))];
    terms.forEach((t, k) => {
      re[k] += t.re;
      im[k] += t.im;
    });
  }
  return Object.freeze({ re: Object.freeze(re), im: Object.freeze(im) });
}
