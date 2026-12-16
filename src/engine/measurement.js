import { X, Y, Z } from './complex.js';
import { applyGate, basisProbabilities } from './statevector.js';
import { copyState } from './qubit.js';

const PAULI_GATES = Object.freeze({ X, Y, Z });

function collapseTo(state, index) {
  const { amps } = state;
  amps.fill(0);
  amps[2 * index] = 1;
}

function firstIndexAbove(probs, u) {
  let cumulative = 0;
  for (let i = 0; i < probs.length; i += 1) {
    cumulative += probs[i];
    if (cumulative > u) return i;
  }
  return probs.findLastIndex((p) => p > 0);
}

export function measureAll(state, u) {
  const index = firstIndexAbove(basisProbabilities(state), u);
  collapseTo(state, index);
  return index;
}

function pauliGate(char) {
  const gate = PAULI_GATES[char];
  if (!gate) throw new RangeError(`pauli character must be one of I, X, Y, Z, got ${char}`);
  return gate;
}

export function applyPauli(state, pauli) {
  if (pauli.length !== state.n) {
    throw new RangeError(`pauli length must be ${state.n}, got ${pauli.length}`);
  }
  for (let k = 0; k < pauli.length; k += 1) {
    if (pauli[k] !== 'I') applyGate(state, pauliGate(pauli[k]), k);
  }
  return state;
}

function innerRe(a, b) {
  let sum = 0;
  for (let k = 0; k < a.length; k += 2) {
    sum += a[k] * b[k] + a[k + 1] * b[k + 1];
  }
  return sum;
}

export function pauliExpectation(state, pauli) {
  const transformed = applyPauli(copyState(state), pauli);
  return innerRe(state.amps, transformed.amps);
}

function outcomeProbability(pPlus, outcome) {
  return outcome === 1 ? pPlus : 1 - pPlus;
}

function chooseOutcome(pPlus, u) {
  const outcome = u < pPlus ? 1 : -1;
  return outcomeProbability(pPlus, outcome) > 0 ? outcome : -outcome;
}

function projectOnto(state, transformed, outcome, probability) {
  const scale = 1 / (2 * Math.sqrt(probability));
  const { amps } = state;
  for (let k = 0; k < amps.length; k += 1) {
    amps[k] = (amps[k] + outcome * transformed.amps[k]) * scale;
  }
  return state;
}

export function measurePauli(state, pauli, u) {
  const pPlus = (1 + pauliExpectation(state, pauli)) / 2;
  const outcome = chooseOutcome(pPlus, u);
  const transformed = applyPauli(copyState(state), pauli);
  projectOnto(state, transformed, outcome, outcomeProbability(pPlus, outcome));
  return outcome;
}
