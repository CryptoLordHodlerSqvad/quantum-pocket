import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranslator } from '../../src/i18n/t.js';
import { emptyCircuit, place } from '../../src/game/circuit.js';
import { blockView } from '../../src/game/circuit-blocks.js';
import {
  cellLabel, bundleLabel, gateText, opText, listLines,
} from '../../src/ui/circuit-labels.js';

const load = (lang) => JSON.parse(readFileSync(`i18n/ui.${lang}.json`, 'utf8'));
const dictionaries = { en: load('en'), it: load('it') };
const translator = (lang) => createTranslator({
  dictionaries,
  lang,
  onMissing: (message) => {
    throw new Error(message);
  },
});

const gate = (piece, row, cols, param) => (param === undefined ? { piece, row, cols } : { piece, row, cols, param });
const t = translator('en');
const tIt = translator('it');

function twoRows() {
  let c = place(emptyCircuit(3), gate('H', 0, [0]));
  c = place(c, gate('CNOT', 1, [0, 2]));
  return place(c, gate('X', 1, [1]));
}

test('empty cell on row 2 col 1 is named Qubit 2, step 3, empty', () => {
  assert.equal(cellLabel(t, emptyCircuit(3), 2, 1), 'Qubit 2, step 3, empty');
});

test('Italian empty cell says vuota and passo', () => {
  assert.equal(cellLabel(tIt, emptyCircuit(3), 2, 1), 'Qubit 2, passo 3, vuota');
});

test('H cell names the piece', () => {
  const c = place(emptyCircuit(2), gate('H', 0, [0]));
  assert.equal(cellLabel(t, c, 0, 0), 'Qubit 1, step 1, H');
});

test('CNOT labels control on the first column and target on the second', () => {
  const c = place(emptyCircuit(3), gate('CNOT', 0, [0, 2]));
  assert.equal(cellLabel(t, c, 0, 0), 'Qubit 1, step 1, control of CNOT');
  assert.equal(cellLabel(t, c, 0, 2), 'Qubit 3, step 1, target of CNOT');
});

test('SWAP both cells say SWAP', () => {
  const c = place(emptyCircuit(2), gate('SWAP', 0, [0, 1]));
  assert.equal(cellLabel(t, c, 0, 0), 'Qubit 1, step 1, SWAP');
  assert.equal(cellLabel(t, c, 0, 1), 'Qubit 2, step 1, SWAP');
});

test('a grover block cell names Grover', () => {
  const c = place(emptyCircuit(3), gate('grover', 0, [0, 1, 2], 1));
  assert.match(cellLabel(t, c, 0, 1), /Grover/);
});

test('bundleLabel counts two gates and one gate', () => {
  const two = place(place(emptyCircuit(4), gate('H', 0, [0])), gate('X', 0, [2]));
  assert.equal(bundleLabel(t, two, 0, [0, 1, 2, 3]), 'Step 1, qubits 1 to 4, 2 gates');
  const one = place(emptyCircuit(4), gate('H', 0, [1]));
  assert.equal(bundleLabel(t, one, 0, [0, 1]), 'Step 1, qubits 1 to 2, 1 gate');
});

test('gateText gives one sentence per kind', () => {
  assert.equal(gateText(t, gate('H', 0, [1])), 'H on qubit 2');
  assert.equal(gateText(t, gate('CNOT', 0, [0, 2])), 'CNOT, control qubit 1, target qubit 3');
  assert.equal(gateText(t, gate('SWAP', 0, [0, 1])), 'SWAP between qubits 1 and 2');
  assert.equal(gateText(t, gate('qft', 0, [0, 1, 2])), 'QFT on qubits 1 to 3');
});

test('listLines has one line per used row in ascending order', () => {
  const lines = listLines(t, 'en', twoRows());
  assert.equal(lines.length, 2);
  assert.equal(lines[0], 'Step 1: H on qubit 1');
  assert.equal(lines[1], 'Step 2: CNOT, control qubit 1, target qubit 3 and X on qubit 2');
});

test('listLines of an empty circuit is []', () => {
  assert.deepEqual(listLines(t, 'en', emptyCircuit(3)), []);
});

test('opText gives non-empty text without placeholders for every op of qft and grover', () => {
  const qft = gate('qft', 0, [0, 1, 2]);
  const grover = gate('grover', 0, [0, 1, 2], 1);
  for (const g of [qft, grover]) {
    const view = blockView(g, 'researcher');
    assert.ok(view.ops.length > 0);
    for (const op of view.ops) {
      const text = opText(t, op);
      assert.notEqual(text, '');
      assert.doesNotMatch(text, /\{/);
    }
  }
});

test('circuit-list.js builds text only through textContent', () => {
  const source = readFileSync('src/ui/circuit-list.js', 'utf8');
  assert.match(source, /textContent/);
  assert.doesNotMatch(source, /innerHTML/);
});
