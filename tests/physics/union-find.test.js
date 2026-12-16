import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createStream } from '../../src/engine/rng.js';
import { repetitionCode, surfaceCode } from '../../src/engine/qec-codes.js';
import { decodingGraph } from '../../src/engine/decoding-graph.js';
import { unionFindDecoder } from '../../src/engine/union-find.js';
import { noiseModel, sampleShot, logicalErrorRate, isFailure } from '../../src/engine/memory.js';
import { lookupDecoder } from '../../src/engine/decoders.js';
import { binomialSigma, expectWithinSigma } from '../helpers/stats.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const SEED = 86;
const SHOTS = 40000;
const CAPACITY_SHOTS = 40000;
const SIGMA_LIMIT = 3;
const CAPACITY_P = 0.03;
const ROUNDS_P = 0.01;
const SINGLE_ERROR_DISTANCES = [3, 5, 7];
const RANDOM_ERRORS = 300;
const RANDOM_ERROR_DISTANCES = [5, 7];

function streamUniforms() {
  const stream = createStream(SEED, 'physics');
  let i = 0;
  return () => stream.at(i++);
}

function shotWithErrors(code, qubits) {
  let i = 0;
  const next = () => {
    const value = qubits.includes(i) ? 0 : 0.99;
    i += 1;
    return value;
  };
  return sampleShot(code, noiseModel({ p: 0.5, rounds: 1 }), next);
}

function distinctQubits(count, nData, next) {
  const chosen = [];
  while (chosen.length < count) {
    const q = Math.floor(next() * nData);
    if (!chosen.includes(q)) chosen.push(q);
  }
  return chosen;
}

const decodeAndCheck = (code, shot, decoder) =>
  isFailure(code, shot.finalData, decoder.decode(code, shot));

describe('space-time decoding graph', () => {
  test('one round of surfaceCode(3) has 2 * 4 + 1 nodes and 9 + 4 edges', () => {
    const graph = decodingGraph(surfaceCode(3), 1);
    assert.equal(graph.nodes, 2 * 4 + 1);
    assert.equal(graph.boundary, 2 * 4);
    assert.equal(graph.edges.length, 9 + 4);
    assert.equal(graph.incident.length, graph.nodes);
  });

  test('time edges carry no qubit and space edges carry the data qubit', () => {
    const graph = decodingGraph(repetitionCode(5), 3);
    const time = graph.edges.filter((edge) => edge.qubit === -1);
    assert.equal(time.length, 3 * 4);
    assert.ok(graph.edges.filter((edge) => edge.qubit >= 0).every((edge) => edge.qubit < 5));
  });
});

describe('union-find decoder corrects errors it should', () => {
  for (const d of SINGLE_ERROR_DISTANCES) {
    test(`every single X error on surfaceCode(${d}) is corrected`, () => {
      const code = surfaceCode(d);
      const decoder = unionFindDecoder(1);
      for (let q = 0; q < code.nData; q += 1) {
        const shot = shotWithErrors(code, [q]);
        assert.equal(decodeAndCheck(code, shot, decoder), false, `single X on qubit ${q}`);
      }
    });
  }

  for (const d of RANDOM_ERROR_DISTANCES) {
    test(`${RANDOM_ERRORS} random errors of weight (d - 1) / 2 on surfaceCode(${d}) are corrected`, () => {
      const code = surfaceCode(d);
      const decoder = unionFindDecoder(1);
      const next = streamUniforms();
      const weight = (d - 1) / 2;
      for (let s = 0; s < RANDOM_ERRORS; s += 1) {
        const shot = shotWithErrors(code, distinctQubits(weight, code.nData, next));
        assert.equal(decodeAndCheck(code, shot, decoder), false, `shot ${s}`);
      }
    });
  }
});

describe('union-find against the golden repetition code and the lookup decoder', () => {
  test('repetitionCode(5) at p = 0.1 matches the golden logical error rate', () => {
    const c = G.repetition_code_logical_error.cases.find((x) => x.p === 0.1 && x.d === 5);
    const result = logicalErrorRate(
      repetitionCode(5),
      noiseModel({ p: 0.1 }),
      unionFindDecoder(1),
      SHOTS,
      streamUniforms(),
    );
    expectWithinSigma(result.rate, c.value, binomialSigma(SHOTS, c.value) / SHOTS, SIGMA_LIMIT);
  });

  test('code capacity at p = 0.03: lookup d 3 > union-find d 5 > union-find d 7', () => {
    const model = noiseModel({ p: CAPACITY_P, q: 0, rounds: 1 });
    const next = streamUniforms();
    const lookup3 = logicalErrorRate(surfaceCode(3), model, lookupDecoder, CAPACITY_SHOTS, next);
    const uf5 = logicalErrorRate(surfaceCode(5), model, unionFindDecoder(1), CAPACITY_SHOTS, next);
    const uf7 = logicalErrorRate(surfaceCode(7), model, unionFindDecoder(1), CAPACITY_SHOTS, next);
    const gap = (a, b) => (a.rate - b.rate) / Math.sqrt(a.sigma ** 2 + b.sigma ** 2);
    assert.ok(gap(lookup3, uf5) > SIGMA_LIMIT, `lookup3 ${lookup3.rate}, uf5 ${uf5.rate}`);
    assert.ok(gap(uf5, uf7) > SIGMA_LIMIT, `uf5 ${uf5.rate}, uf7 ${uf7.rate}`);
  });

  test('lookup decoder on surfaceCode(3) is not worse than union-find at p = 0.03', () => {
    const model = noiseModel({ p: CAPACITY_P, rounds: 1 });
    const next = streamUniforms();
    const lookup = logicalErrorRate(surfaceCode(3), model, lookupDecoder, CAPACITY_SHOTS, next);
    const uf = logicalErrorRate(surfaceCode(3), model, unionFindDecoder(1), CAPACITY_SHOTS, next);
    const combined = Math.sqrt(lookup.sigma ** 2 + uf.sigma ** 2);
    assert.ok(
      lookup.rate <= uf.rate + SIGMA_LIMIT * combined,
      `lookup ${lookup.rate}, union-find ${uf.rate}, combined sigma ${combined}`,
    );
  });
});

describe('union-find with measurement errors over rounds', () => {
  test('repetitionCode with rounds = d: d 5 is better than d 3 by more than 3 combined sigma', () => {
    const next = streamUniforms();
    const run = (d) =>
      logicalErrorRate(
        repetitionCode(d),
        noiseModel({ p: ROUNDS_P, q: ROUNDS_P, rounds: d }),
        unionFindDecoder(d),
        SHOTS,
        next,
      );
    const r3 = run(3);
    const r5 = run(5);
    const combined = Math.sqrt(r3.sigma ** 2 + r5.sigma ** 2);
    assert.ok(r3.rate - r5.rate > SIGMA_LIMIT * combined, `d=3 ${r3.rate}, d=5 ${r5.rate}`);
    assert.equal(r5.model.kind, 'data+measurement');
    assert.equal(r5.model.rounds, 5);
  });
});
