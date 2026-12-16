import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyCircuit, place } from '../../src/game/circuit.js';
import { MAX_SERIAL_LENGTH, serializeCircuit, parseCircuit } from '../../src/game/circuit-serial.js';

const gate = (piece, row, cols, param) => (param === undefined ? { piece, row, cols } : { piece, row, cols, param });

const EXAMPLE = '{"v":1,"qubits":4,"gates":[{"piece":"H","row":0,"cols":[2]},{"piece":"grover","row":3,"cols":[0,1,2,3],"param":5}]}';

function sample() {
  let c = emptyCircuit(4);
  c = place(c, gate('H', 0, [0]));
  c = place(c, gate('CNOT', 1, [0, 1]));
  c = place(c, gate('SWAP', 2, [2, 3]));
  c = place(c, gate('grover', 3, [0, 1], 1));
  c = place(c, gate('qft', 4, [2, 3]));
  return c;
}

test('round trip deep-equals for empty, mixed and block circuits', () => {
  for (const c of [emptyCircuit(1), emptyCircuit(12), sample()]) {
    assert.deepEqual(parseCircuit(serializeCircuit(c)), c);
  }
});

test('serialized example format parses back to the same string', () => {
  const parsed = parseCircuit(EXAMPLE);
  assert.notEqual(parsed, null);
  assert.equal(serializeCircuit(parsed), EXAMPLE);
});

test('serializeCircuit writes param only when defined', () => {
  assert.equal(serializeCircuit(emptyCircuit(2)), '{"v":1,"qubits":2,"gates":[]}');
});

test('parseCircuit returns null for malformed, untrusted or invalid input', () => {
  const bad = [
    42, null, '', 'not json', '[]', '{}',
    '{"v":2,"qubits":1,"gates":[]}',
    '{"v":"1","qubits":1,"gates":[]}',
    '{"v":1,"qubits":0,"gates":[]}',
    '{"v":1,"qubits":13,"gates":[]}',
    '{"v":1,"qubits":2.5,"gates":[]}',
    '{"v":1,"qubits":2,"gates":{}}',
    `{"v":1,"qubits":12,"gates":[${Array(145).fill('{"piece":"H","row":0,"cols":[0]}').join(',')}]}`,
    '{"v":1,"qubits":2,"gates":[{"piece":"Q","row":0,"cols":[0]}]}',
    '{"v":1,"qubits":2,"gates":[{"piece":"constructor","row":0,"cols":[0]}]}',
    '{"v":1,"qubits":2,"gates":[{"piece":"H","row":12,"cols":[0]}]}',
    '{"v":1,"qubits":2,"gates":[{"piece":"H","row":-1,"cols":[0]}]}',
    '{"v":1,"qubits":2,"gates":[{"piece":"H","row":1.5,"cols":[0]}]}',
    '{"v":1,"qubits":2,"gates":[{"piece":"H","row":0,"cols":[2]}]}',
    '{"v":1,"qubits":2,"gates":[{"piece":"CNOT","row":0,"cols":[1,1]}]}',
    '{"v":1,"qubits":4,"gates":[{"piece":"grover","row":0,"cols":[0,2,3],"param":1}]}',
    '{"v":1,"qubits":4,"gates":[{"piece":"H","row":0,"cols":[0]},{"piece":"X","row":0,"cols":[0]}]}',
    '{"v":1,"qubits":4,"gates":[{"piece":"grover","row":0,"cols":[0,1]}]}',
    '{"v":1,"qubits":1,"gates":[],"extra":1}',
    '{"v":1,"qubits":1,"gates":[{"piece":"H","row":0,"cols":[0],"extra":1}]}',
    '{"v":1,"qubits":1,"gates":[{"piece":"H","row":0,"cols":"0"}]}',
    `${' '.repeat(MAX_SERIAL_LENGTH + 1 - EXAMPLE.length)}${EXAMPLE}`,
  ];
  for (const text of bad) {
    assert.equal(parseCircuit(text), null, String(text).slice(0, 80));
  }
  assert.equal(parseCircuit(`${' '.repeat(MAX_SERIAL_LENGTH - EXAMPLE.length)}${EXAMPLE}`) !== null, true);
});

test('__proto__ keys are rejected without polluting Object.prototype', () => {
  const top = '{"__proto__":{"polluted":1},"v":1,"qubits":1,"gates":[]}';
  assert.equal(parseCircuit(top), null);
  assert.equal(({}).polluted, undefined);
  const inGate = '{"v":1,"qubits":1,"gates":[{"__proto__":{"piece":"H"},"piece":"H","row":0,"cols":[0]}]}';
  assert.equal(parseCircuit(inGate), null);
});

test('parseCircuit never throws on deterministic random-looking strings', () => {
  const alphabet = '{}[]",:0123456789-.vqubitsgatepiercolsparam ';
  let seed = 12345;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed;
  };
  for (let i = 0; i < 200; i++) {
    const length = next() % 80;
    let text = '';
    for (let j = 0; j < length; j++) text += alphabet[next() % alphabet.length];
    assert.doesNotThrow(() => parseCircuit(text));
  }
});
