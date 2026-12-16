import { X, Y, Z } from './complex.js';
import { applyGate } from './statevector.js';

const PAULI_GATES = Object.freeze({ X, Y, Z });
const SINGLE_CHARS = Object.freeze(['I', 'X', 'Y', 'Z']);
const PAIR_STRINGS = Object.freeze(
  SINGLE_CHARS.flatMap((first) => SINGLE_CHARS.map((second) => `${first}${second}`)).filter(
    (pair) => pair !== 'II',
  ),
);
const SUM_TOLERANCE = 1e-12;

function assertProbability(name, value) {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${name} must be a finite number in [0, 1], got ${value}`);
  }
}

export function pauliChannel({ x, y, z }) {
  assertProbability('x', x);
  assertProbability('y', y);
  assertProbability('z', z);
  if (x + y + z > 1 + SUM_TOLERANCE) {
    throw new RangeError(`x + y + z must not exceed 1, got ${x + y + z}`);
  }
  return Object.freeze({ x, y, z });
}

export function bitFlip(p) {
  return pauliChannel({ x: p, y: 0, z: 0 });
}

export function phaseFlip(p) {
  return pauliChannel({ x: 0, y: 0, z: p });
}

export function depolarizing(p) {
  return pauliChannel({ x: p / 3, y: p / 3, z: p / 3 });
}

export function samplePauli({ x, y, z }, u) {
  if (u < x) return 'X';
  if (u < x + y) return 'Y';
  if (u < x + y + z) return 'Z';
  return 'I';
}

function applyPauliChar(state, qubit, char) {
  if (char !== 'I') applyGate(state, PAULI_GATES[char], qubit);
}

export function applyChannel(state, qubit, channel, u) {
  const char = samplePauli(channel, u);
  applyPauliChar(state, qubit, char);
  return char;
}

export function sampleTwoQubitPauli(p, u1, u2) {
  if (u1 >= p) return 'II';
  return PAIR_STRINGS[Math.min(14, Math.floor(15 * u2))];
}

export function applyTwoQubitChannel(state, a, b, p, u1, u2) {
  const pair = sampleTwoQubitPauli(p, u1, u2);
  applyPauliChar(state, a, pair[0]);
  applyPauliChar(state, b, pair[1]);
  return pair;
}
