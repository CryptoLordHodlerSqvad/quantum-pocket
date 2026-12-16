// Memory experiment: repeated syndrome extraction under X data noise and flipped syndrome readout, on a Pauli frame.

import {
  createFrame,
  injectPauli,
  applyH,
  applyCnot,
  measureFlipZ,
  resetQubit,
} from './pauliframe.js';

function inUnit(v) {
  return typeof v === 'number' && v >= 0 && v <= 1;
}

export function noiseModel({ p, q = 0, rounds = 1 }) {
  if (!inUnit(p) || !inUnit(q) || !Number.isInteger(rounds) || rounds < 1) {
    throw new RangeError(
      `noise needs p, q in [0, 1] and integer rounds >= 1, got p=${p} q=${q} rounds=${rounds}`,
    );
  }
  return Object.freeze({ p, q, rounds, kind: q === 0 ? 'data' : 'data+measurement' });
}

const zChecks = (code) => code.checks.filter((check) => check.type === 'Z');

function parityOf(bits, indices) {
  return indices.reduce((acc, i) => acc ^ bits[i], 0);
}

function parities(bits, checks) {
  return Uint8Array.from(checks, (check) => parityOf(bits, check.data));
}

function xor(a, b) {
  return Uint8Array.from(a, (v, i) => v ^ b[i]);
}

function injectDataNoise(frame, code, p, next) {
  for (let q = 0; q < code.nData; q += 1) {
    if (next() < p) injectPauli(frame, q, 'X');
  }
}

function extractCheck(frame, check) {
  const a = check.ancilla;
  if (check.type === 'X') {
    applyH(frame, a);
    for (const d of check.data) applyCnot(frame, a, d);
    applyH(frame, a);
  } else {
    for (const d of check.data) applyCnot(frame, d, a);
  }
}

function readZChecks(frame, checks, q, next) {
  return Uint8Array.from(checks, (check) => {
    const flip = q > 0 && next() < q ? 1 : 0;
    return measureFlipZ(frame, check.ancilla) ^ flip;
  });
}

function runRound(frame, code, model, next) {
  injectDataNoise(frame, code, model.p, next);
  for (const check of code.checks) extractCheck(frame, check);
  const syndrome = readZChecks(frame, zChecks(code), model.q, next);
  for (const check of code.checks) resetQubit(frame, check.ancilla);
  return syndrome;
}

export function sampleShot(code, model, next) {
  const frame = createFrame(code.nQubits);
  const checks = zChecks(code);
  let previous = new Uint8Array(checks.length);
  const detections = [];
  for (let round = 0; round < model.rounds; round += 1) {
    const syndrome = runRound(frame, code, model, next);
    detections.push(xor(syndrome, previous));
    previous = syndrome;
  }
  const finalData = Uint8Array.from(frame.x.subarray(0, code.nData));
  detections.push(xor(parities(finalData, checks), previous));
  return { detections, finalData };
}

export function isFailure(code, finalData, correction) {
  const corrected = xor(finalData, correction);
  if (parities(corrected, zChecks(code)).some((v) => v !== 0)) {
    throw new Error('decoder did not return to the code space');
  }
  return parityOf(corrected, code.logicalZ) === 1;
}

export function logicalErrorRate(code, model, decoder, shots, next) {
  let failures = 0;
  for (let i = 0; i < shots; i += 1) {
    const shot = sampleShot(code, model, next);
    if (isFailure(code, shot.finalData, decoder.decode(code, shot))) failures += 1;
  }
  const rate = failures / shots;
  return {
    model: {
      code: code.name,
      d: code.d,
      decoder: decoder.name,
      p: model.p,
      q: model.q,
      rounds: model.rounds,
      kind: model.kind,
    },
    shots,
    failures,
    rate,
    sigma: Math.sqrt((rate * (1 - rate)) / shots),
  };
}
