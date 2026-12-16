import { describe, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { repetitionCode } from '../../src/engine/qec-codes.js';
import { majorityDecoder } from '../../src/engine/decoders.js';
import { unionFindDecoder } from '../../src/engine/union-find.js';
import { noiseModel, sampleShot, isFailure, logicalErrorRate } from '../../src/engine/memory.js';
import { sampleShotStatevector } from '../helpers/statevector-memory.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer.repetition_code_logical_error;

const SHOTS = 20000;
const SIGMA_LIMIT = 3;
const MODELS = [noiseModel({ p: 0.1 }), noiseModel({ p: 0.05, q: 0.05, rounds: 3 })];

function uniformsFrom(stream) {
  let i = 0;
  return () => {
    const value = stream.at(i);
    i += 1;
    return value;
  };
}

const frameNext = uniformsFrom(createStream(86, 'physics'));
const stateNext = uniformsFrom(createStream(87, 'physics'));

function statevectorRate(code, model, decoder, shots, next) {
  let failures = 0;
  for (let s = 0; s < shots; s += 1) {
    const shot = sampleShotStatevector(code, model, next);
    if (isFailure(code, shot.finalData, decoder.decode(code, shot))) failures += 1;
  }
  return failures / shots;
}

function decoderFor(model) {
  return model.rounds === 1 ? majorityDecoder : unionFindDecoder(model.rounds);
}

describe('Pauli frame against the state vector on repetition codes', () => {
  for (const d of [3, 5]) {
    for (const model of MODELS) {
      test(`d = ${d}, p = ${model.p}, q = ${model.q}, rounds = ${model.rounds}: rates agree`, () => {
        const code = repetitionCode(d);
        const decoder = decoderFor(model);
        const frame = logicalErrorRate(code, model, decoder, SHOTS, frameNext).rate;
        const exact = statevectorRate(code, model, decoder, SHOTS, stateNext);
        const pooled = (frame + exact) / 2;
        const sigma = (Math.sqrt(2) * binomialSigma(SHOTS, pooled)) / SHOTS;
        expectWithinSigma(exact, frame, sigma, SIGMA_LIMIT);
      });
    }
  }
});

describe('Pauli frame and state vector against the golden repetition code', () => {
  for (const d of [3, 5]) {
    test(`d = ${d}, one round, p = 0.1 matches the golden logical error rate`, () => {
      const code = repetitionCode(d);
      const model = noiseModel({ p: 0.1 });
      const { value } = G.cases.find((c) => c.p === 0.1 && c.d === d);
      const sigma = binomialSigma(SHOTS, value) / SHOTS;
      const frame = logicalErrorRate(code, model, majorityDecoder, SHOTS, frameNext).rate;
      const exact = statevectorRate(code, model, majorityDecoder, SHOTS, stateNext);
      expectWithinSigma(frame, value, sigma, SIGMA_LIMIT);
      expectWithinSigma(exact, value, sigma, SIGMA_LIMIT);
    });
  }
});
