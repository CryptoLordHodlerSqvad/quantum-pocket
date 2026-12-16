import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { repetitionCode, surfaceCode } from '../../src/engine/qec-codes.js';
import { noiseModel, logicalErrorRate, isFailure } from '../../src/engine/memory.js';
import { majorityDecoder, matchingDecoder, lookupDecoder } from '../../src/engine/decoders.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';
import { moreQubitsAlwaysBetter } from '../fixtures/naive-qc-codes.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 86;
const SHOTS = 40000;
const LAMBDA_SHOTS = 200000;
const SIGMA_LIMIT = 3;
const RANDOM_READOUTS = 2000;
const MAX_D = 29;
const SURFACE_DATA = 9;
const SURFACE_TABLE_SIZE = 16;

const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));

function streamUniforms() {
  const stream = createStream(SEED, 'physics');
  let i = 0;
  return () => stream.at(i++);
}

function measure(d, p, shots, next) {
  return logicalErrorRate(repetitionCode(d), noiseModel({ p }), matchingDecoder, shots, next);
}

describe('repetition code with 1D matching against the binomial', () => {
  for (const c of G.repetition_code_logical_error.cases) {
    test(`p = ${c.p}, d = ${c.d}: measured rate matches the golden binomial`, () => {
      const result = measure(c.d, c.p, SHOTS, streamUniforms());
      expectWithinSigma(result.rate, c.value, binomialSigma(SHOTS, c.value), SIGMA_LIMIT);
    });
  }

  test('the model field records the repetition code, matching decoder and data noise', () => {
    const { model } = measure(3, 0.1, SHOTS, streamUniforms());
    assert.deepEqual(model, {
      code: 'repetition',
      d: 3,
      decoder: 'matching-1d',
      p: 0.1,
      q: 0,
      rounds: 1,
      kind: 'data',
    });
  });
});

describe('majority and matching agree on final readouts', () => {
  test('same correction on 2000 random readouts for every odd d in 3..29', () => {
    const next = streamUniforms();
    for (let d = 3; d <= MAX_D; d += 2) {
      const code = repetitionCode(d);
      for (let s = 0; s < RANDOM_READOUTS; s += 1) {
        const finalData = Uint8Array.from({ length: d }, () => (next() < 0.5 ? 1 : 0));
        const shot = { detections: [], finalData };
        assert.deepEqual(
          majorityDecoder.decode(code, shot),
          matchingDecoder.decode(code, shot),
          `d = ${d}, readout ${finalData.join('')}`,
        );
      }
    }
  });
});

describe('above threshold a longer repetition code is worse', () => {
  test('measured d = 5 rate exceeds d = 3 rate by more than 3 combined sigma at p = 0.6', () => {
    const next = streamUniforms();
    const r3 = measure(3, 0.6, SHOTS, next);
    const r5 = measure(5, 0.6, SHOTS, next);
    const combined = Math.sqrt(r3.sigma ** 2 + r5.sigma ** 2);
    assert.ok(r5.rate - r3.rate > SIGMA_LIMIT * combined, `d=5 ${r5.rate}, d=3 ${r3.rate}`);
  });

  test('the naive ordering p^3 < p^2 (more qubits always better) is false for the measurement', () => {
    assert.ok(moreQubitsAlwaysBetter(0.6, 5) < moreQubitsAlwaysBetter(0.6, 3));
    const next = streamUniforms();
    const r3 = measure(3, 0.6, SHOTS, next);
    const r5 = measure(5, 0.6, SHOTS, next);
    assert.ok(r5.rate > r3.rate);
  });
});

describe('error suppression factor Lambda = p_L(3) / p_L(5)', () => {
  for (const c of G.repetition_code_lambda.cases) {
    test(`p = ${c.p}: measured ratio matches the golden Lambda`, () => {
      const shots = c.p < 0.5 ? LAMBDA_SHOTS : SHOTS;
      const next = streamUniforms();
      const a = measure(3, c.p, shots, next);
      const b = measure(5, c.p, shots, next);
      const ratio = a.rate / b.rate;
      const sigma = ratio * Math.sqrt((a.sigma / a.rate) ** 2 + (b.sigma / b.rate) ** 2);
      expectWithinSigma(ratio, c.value, sigma, SIGMA_LIMIT);
    });
  }
});

describe('lookup decoder on the surface code d = 3', () => {
  const code = surfaceCode(3);

  test('corrects every single X error', () => {
    for (let q = 0; q < SURFACE_DATA; q += 1) {
      const finalData = new Uint8Array(SURFACE_DATA);
      finalData[q] = 1;
      const shot = { detections: [], finalData };
      const correction = lookupDecoder.decode(code, shot);
      assert.equal(isFailure(code, finalData, correction), false, `single X on qubit ${q}`);
    }
  });

  test('its table has 16 entries, one per syndrome of the 4 Z checks', () => {
    const corrections = new Set();
    for (let pattern = 0; pattern < 2 ** SURFACE_DATA; pattern += 1) {
      const finalData = Uint8Array.from({ length: SURFACE_DATA }, (_, j) => (pattern >> j) & 1);
      corrections.add(lookupDecoder.decode(code, { detections: [], finalData }).join(''));
    }
    assert.equal(corrections.size, SURFACE_TABLE_SIZE);
  });
});

describe('matching decoder size limit', () => {
  test('throws for repetitionCode(31)', () => {
    const finalData = new Uint8Array(31);
    assert.throws(
      () => matchingDecoder.decode(repetitionCode(31), { detections: [], finalData }),
      RangeError,
    );
  });
});
