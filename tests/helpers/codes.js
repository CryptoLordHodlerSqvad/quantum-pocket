import { X, Z, H, rotationY } from '../../src/engine/complex.js';
import { applyGate, applyControlled, createState } from '../../src/engine/statevector.js';
import { measurePauli } from '../../src/engine/measurement.js';

const BIT_QUBITS = 3;
const SHOR_QUBITS = 9;
const BLOCK_FIRSTS = Object.freeze([0, 3, 6]);
const BLOCK_SIZE = 3;
const SYNDROME_INDEX = Object.freeze({ '-1,1': 0, '-1,-1': 1, '1,-1': 2 });
const BLOCKS_01 = Object.freeze([0, 1, 2, 3, 4, 5]);
const BLOCKS_12 = Object.freeze([3, 4, 5, 6, 7, 8]);

function syndromeIndex(syndrome) {
  return SYNDROME_INDEX[syndrome.join(',')];
}

function pauliOn(char, qubits) {
  const letters = Array(SHOR_QUBITS).fill('I');
  for (const q of qubits) letters[q] = char;
  return letters.join('');
}

function encodeBlock(state, first) {
  applyControlled(state, X, first, first + 1);
  applyControlled(state, X, first, first + 2);
}

export function encodeBit(alpha, beta) {
  const state = createState(BIT_QUBITS);
  applyGate(state, rotationY(2 * Math.atan2(beta, alpha)), 0);
  applyControlled(state, X, 0, 1);
  applyControlled(state, X, 0, 2);
  return state;
}

export function correctBit(state, u1, u2) {
  const syndrome = [measurePauli(state, 'ZZI', u1), measurePauli(state, 'IZZ', u2)];
  const qubit = syndromeIndex(syndrome);
  if (qubit !== undefined) applyGate(state, X, qubit);
  return syndrome;
}

export function encodeShor(alpha, beta) {
  const state = createState(SHOR_QUBITS);
  applyGate(state, rotationY(2 * Math.atan2(beta, alpha)), 0);
  applyControlled(state, X, 0, 3);
  applyControlled(state, X, 0, 6);
  for (const first of BLOCK_FIRSTS) applyGate(state, H, first);
  for (const first of BLOCK_FIRSTS) encodeBlock(state, first);
  return state;
}

function correctBlockBitFlips(state, next) {
  for (const first of BLOCK_FIRSTS) {
    const syndrome = [
      measurePauli(state, pauliOn('Z', [first, first + 1]), next()),
      measurePauli(state, pauliOn('Z', [first + 1, first + 2]), next()),
    ];
    const offset = syndromeIndex(syndrome);
    if (offset !== undefined) applyGate(state, X, first + offset);
  }
}

function correctBlockPhaseFlip(state, next) {
  const syndrome = [
    measurePauli(state, pauliOn('X', BLOCKS_01), next()),
    measurePauli(state, pauliOn('X', BLOCKS_12), next()),
  ];
  const block = syndromeIndex(syndrome);
  if (block !== undefined) applyGate(state, Z, block * BLOCK_SIZE);
  return syndrome;
}

export function correctShor(state, next) {
  correctBlockBitFlips(state, next);
  return correctBlockPhaseFlip(state, next);
}

export function fidelity(a, b) {
  let re = 0;
  let im = 0;
  for (let k = 0; k < a.amps.length; k += 2) {
    re += a.amps[k] * b.amps[k] + a.amps[k + 1] * b.amps[k + 1];
    im += a.amps[k] * b.amps[k + 1] - a.amps[k + 1] * b.amps[k];
  }
  return re * re + im * im;
}
