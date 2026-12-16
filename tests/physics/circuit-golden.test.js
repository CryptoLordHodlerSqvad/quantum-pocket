import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rotationY } from '../../src/engine/complex.js';
import { applyQft } from '../../src/engine/qft.js';
import { applyGate, basisProbabilities, createState } from '../../src/engine/statevector.js';
import { compile, runOps } from '../../src/game/circuit-compile.js';
import { emptyCircuit, place } from '../../src/game/circuit.js';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const G = golden.quantum_computer;

const FLOAT_TOLERANCE = 1e-12;
const tolerance = (entry) => entry.tolerance.absolute ?? FLOAT_TOLERANCE;
const findCase = (entry, fields) =>
  entry.cases.find((c) => Object.entries(fields).every(([key, value]) => c[key] === value));
const near = (actual, expected, tol) => Math.abs(actual - expected) <= tol;
const range = (n) => Array.from({ length: n }, (_, i) => i);

function circuitWith(qubits, gates) {
  return gates.reduce(place, emptyCircuit(qubits));
}

function runCircuit(qubits, gates) {
  return runOps(createState(qubits), compile(circuitWith(qubits, gates)));
}

function rotatedState(n) {
  const state = createState(n);
  range(n).forEach((q) => applyGate(state, rotationY(0.3 + 0.7 * q), q));
  return state;
}

describe('circuit QFT block: uniform output from |0..0>', () => {
  for (const n of [3, 6]) {
    test(`${n} qubits: every probability is the golden 1/2^n`, () => {
      const entry = findCase(G.qft_zero_uniform, { n });
      const probs = basisProbabilities(
        runCircuit(n, [{ piece: 'qft', row: 0, cols: range(n) }]),
      );
      for (const p of probs) {
        assert.ok(near(p, entry.value, tolerance(G.qft_zero_uniform)), `p = ${p}`);
      }
    });
  }
});

describe('circuit QFT block: the compiled ops match applyQft amplitude by amplitude', () => {
  test('same non-trivial state, 3 qubits', () => {
    const n = 3;
    const expected = applyQft(rotatedState(n), range(n));
    const actual = runOps(rotatedState(n), compile(circuitWith(n, [{ piece: 'qft', row: 0, cols: range(n) }])));
    expected.amps.forEach((value, i) => {
      assert.ok(near(actual.amps[i], value, FLOAT_TOLERANCE), `amp ${i}`);
    });
  });
});

describe('circuit Grover block: marked-input probability against the golden cases', () => {
  const GROVER_QUBITS = 4;
  const INPUT_MASK = 2 ** (GROVER_QUBITS - 1) - 1;
  const inputProbability = (state, x) =>
    basisProbabilities(state).reduce((sum, p, i) => ((i & INPUT_MASK) === x ? sum + p : sum), 0);

  function groverCircuit(marked, k) {
    const prep = [
      { piece: 'X', row: 0, cols: [3] },
      ...range(GROVER_QUBITS).map((col) => ({ piece: 'H', row: 1, cols: [col] })),
    ];
    const blocks = range(k).map((i) => ({
      piece: 'grover',
      row: 2 + i,
      cols: range(GROVER_QUBITS),
      param: marked,
    }));
    return [...prep, ...blocks];
  }

  for (let k = 0; k <= 3; k += 1) {
    test(`k = ${k}: every marked value gives the golden probability`, () => {
      const entry = findCase(G.grover_success, { N: 8, k });
      for (let marked = 0; marked < 8; marked += 1) {
        const state = runCircuit(GROVER_QUBITS, groverCircuit(marked, k));
        const p = inputProbability(state, marked);
        assert.ok(near(p, entry.value, tolerance(G.grover_success)), `marked ${marked}, p = ${p}`);
      }
    });
  }
});
