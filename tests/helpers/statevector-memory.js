// State-vector twin of sampleShot in memory.js: the same noise and readout, simulated exactly on code.nQubits qubits.

import { X } from '../../src/engine/complex.js';
import { applyControlled, createState } from '../../src/engine/statevector.js';
import { applyPauli, measureAll } from '../../src/engine/measurement.js';

function assertRepetition(code) {
  if (code.name !== 'repetition') {
    throw new Error(`statevector sampling needs the repetition code, got ${code.name}`);
  }
}

function bitOf(index, k) {
  return (index >> k) & 1;
}

function xor(a, b) {
  return Uint8Array.from(a, (v, i) => v ^ b[i]);
}

function parityOf(bits, indices) {
  return indices.reduce((acc, i) => acc ^ bits[i], 0);
}

function pauliOn(n, qubits) {
  return Array.from({ length: n }, (_, k) => (qubits.includes(k) ? 'X' : 'I')).join('');
}

function injectDataNoise(state, code, p, next) {
  const hit = [];
  for (let q = 0; q < code.nData; q += 1) {
    if (next() < p) hit.push(q);
  }
  applyPauli(state, pauliOn(code.nQubits, hit));
}

function extractChecks(state, checks) {
  for (const check of checks) {
    for (const d of check.data) applyControlled(state, X, d, check.ancilla);
  }
}

function readRound(state, checks, q, next) {
  const index = measureAll(state, next());
  const syndrome = Uint8Array.from(checks, (check) => {
    const flip = q > 0 && next() < q ? 1 : 0;
    return bitOf(index, check.ancilla) ^ flip;
  });
  const set = checks.map((check) => check.ancilla).filter((a) => bitOf(index, a) === 1);
  applyPauli(state, pauliOn(state.n, set));
  return syndrome;
}

export function sampleShotStatevector(code, model, next) {
  assertRepetition(code);
  const state = createState(code.nQubits);
  const { checks } = code;
  let previous = new Uint8Array(checks.length);
  const detections = [];
  for (let round = 0; round < model.rounds; round += 1) {
    injectDataNoise(state, code, model.p, next);
    extractChecks(state, checks);
    const syndrome = readRound(state, checks, model.q, next);
    detections.push(xor(syndrome, previous));
    previous = syndrome;
  }
  const index = measureAll(state, next());
  const finalData = Uint8Array.from({ length: code.nData }, (_, k) => bitOf(index, k));
  const parities = Uint8Array.from(checks, (check) => parityOf(finalData, check.data));
  detections.push(xor(parities, previous));
  return { detections, finalData };
}
