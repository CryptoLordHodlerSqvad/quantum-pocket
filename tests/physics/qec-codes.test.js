import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { repetitionCode, surfaceCode } from '../../src/engine/qec-codes.js';
import { noiseModel, sampleShot, isFailure } from '../../src/engine/memory.js';

const DISTANCES = [3, 5, 7];
const HIGH = () => 0.99;

const ofType = (code, type) => code.checks.filter((check) => check.type === type);
const shared = (a, b) => a.data.filter((q) => b.data.includes(q)).length;

function sequence(values) {
  let i = 0;
  return () => {
    const value = values(i);
    i += 1;
    return value;
  };
}

describe('surface code layout', () => {
  for (const d of DISTANCES) {
    test(`d=${d} has (d^2-1)/2 checks of each type and 2d^2-1 qubits`, () => {
      const code = surfaceCode(d);
      assert.equal(ofType(code, 'Z').length, (d * d - 1) / 2);
      assert.equal(ofType(code, 'X').length, (d * d - 1) / 2);
      assert.equal(code.nQubits, 2 * d * d - 1);
    });

    test(`d=${d} checks have 2 or 4 data qubits, each data qubit in 1 or 2 checks of each type`, () => {
      const code = surfaceCode(d);
      for (const check of code.checks) {
        assert.ok([2, 4].includes(check.data.length));
      }
      for (const type of ['Z', 'X']) {
        const checks = ofType(code, type);
        for (let q = 0; q < code.nData; q += 1) {
          const count = checks.filter((check) => check.data.includes(q)).length;
          assert.ok(count === 1 || count === 2, `qubit ${q} in ${count} ${type} checks`);
        }
      }
    });

    test(`d=${d} Z and X checks commute and logicalZ commutes with X checks`, () => {
      const code = surfaceCode(d);
      for (const z of ofType(code, 'Z')) {
        for (const x of ofType(code, 'X')) {
          assert.equal(shared(z, x) % 2, 0);
        }
      }
      for (const x of ofType(code, 'X')) {
        assert.equal(x.data.filter((q) => code.logicalZ.includes(q)).length % 2, 0);
      }
    });

    test(`d=${d} column 0 is a logical X`, () => {
      const code = surfaceCode(d);
      const column = { data: Array.from({ length: d }, (_, r) => r * d) };
      assert.equal(shared(column, { data: code.logicalZ }), 1);
      for (const z of ofType(code, 'Z')) {
        assert.equal(shared(column, z) % 2, 0);
      }
    });
  }
});

describe('repetition code layout', () => {
  test('repetitionCode(5) has 4 Z checks on neighbouring pairs', () => {
    const code = repetitionCode(5);
    assert.equal(code.checks.length, 4);
    assert.deepEqual(code.checks.map((c) => c.data), [[0, 1], [1, 2], [2, 3], [3, 4]]);
    assert.deepEqual(code.logicalZ, [0]);
  });

  test('repetitionCode(4) throws', () => {
    assert.throws(() => repetitionCode(4), RangeError);
  });
});

describe('memory shots', () => {
  test('with p = 0 and q = 0 every detection and the final data are 0', () => {
    const model = noiseModel({ p: 0, rounds: 3 });
    for (const code of [repetitionCode(3), surfaceCode(3)]) {
      const shot = sampleShot(code, model, HIGH);
      assert.equal(shot.detections.length, 4);
      for (const layer of shot.detections) assert.ok(layer.every((v) => v === 0));
      assert.ok(shot.finalData.every((v) => v === 0));
    }
  });

  test('an X on data 4 in round 1 of surfaceCode(3) fires exactly the Z checks containing it', () => {
    const code = surfaceCode(3);
    const roundOneQubitFour = code.nData + 4;
    const next = sequence((i) => (i === roundOneQubitFour ? 0 : 0.99));
    const shot = sampleShot(code, noiseModel({ p: 0.5, rounds: 3 }), next);
    const expected = ofType(code, 'Z').map((check) => (check.data.includes(4) ? 1 : 0));
    assert.deepEqual(Array.from(shot.detections[1]), expected);
    assert.deepEqual(Array.from(shot.detections[0]), expected.map(() => 0));
    assert.deepEqual(Array.from(shot.detections[2]), expected.map(() => 0));
    assert.deepEqual(Array.from(shot.detections[3]), expected.map(() => 0));
  });

  test('with q = 1 and p = 0 on repetitionCode(3) the flipped readout shows in layers 0 and final', () => {
    const code = repetitionCode(3);
    const shot = sampleShot(code, noiseModel({ p: 0, q: 1, rounds: 3 }), HIGH);
    assert.deepEqual(Array.from(shot.detections[0]), [1, 1]);
    assert.deepEqual(Array.from(shot.detections[1]), [0, 0]);
    assert.deepEqual(Array.from(shot.detections[2]), [0, 0]);
    assert.deepEqual(Array.from(shot.detections[3]), [1, 1]);
  });

  test('isFailure reads the logical parity and rejects a non-codeword', () => {
    const code = repetitionCode(3);
    const finalData = new Uint8Array([1, 1, 1]);
    assert.equal(isFailure(code, finalData, new Uint8Array(3)), true);
    assert.equal(isFailure(code, finalData, new Uint8Array([1, 1, 1])), false);
    assert.throws(() => isFailure(code, new Uint8Array([1, 0, 0]), new Uint8Array(3)), Error);
  });
});

describe('noise model', () => {
  test('rejects p = 1.5 and rounds = 0', () => {
    assert.throws(() => noiseModel({ p: 1.5 }), RangeError);
    assert.throws(() => noiseModel({ p: 0.1, rounds: 0 }), RangeError);
  });

  test('reports kind data when q = 0', () => {
    assert.equal(noiseModel({ p: 0.1 }).kind, 'data');
    assert.equal(noiseModel({ p: 0.1, q: 0.1 }).kind, 'data+measurement');
  });
});
