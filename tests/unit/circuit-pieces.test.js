import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PIECES, pieceOf, validParam, drawer } from '../../src/game/circuit-pieces.js';

test('every piece has its kind and minimum width', () => {
  const expected = {
    H: ['single', 1], X: ['single', 1], Y: ['single', 1], Z: ['single', 1], S: ['single', 1], T: ['single', 1],
    CNOT: ['two', 2], CZ: ['two', 2], SWAP: ['two', 2],
    grover: ['block', 2], qft: ['block', 2], modexp15: ['block', 5],
  };
  assert.equal(PIECES.size, Object.keys(expected).length);
  for (const [id, [kind, minWidth]] of Object.entries(expected)) {
    assert.deepEqual({ kind: pieceOf(id).kind, minWidth: pieceOf(id).minWidth }, { kind, minWidth }, id);
  }
});

test('pieceOf returns null for prototype keys and non-strings', () => {
  assert.equal(pieceOf('__proto__'), null);
  assert.equal(pieceOf('constructor'), null);
  assert.equal(pieceOf('toString'), null);
  assert.equal(pieceOf(3), null);
});

test('grover parameter is an integer below 2^(width-1)', () => {
  const grover = pieceOf('grover');
  assert.equal(validParam(grover, 4, 0), true);
  assert.equal(validParam(grover, 4, 7), true);
  assert.equal(validParam(grover, 4, 8), false);
  assert.equal(validParam(grover, 4, -1), false);
  assert.equal(validParam(grover, 4, 1.5), false);
  assert.equal(validParam(grover, 4, undefined), false);
});

test('modexp15 parameter is a coprime of 15', () => {
  const modexp = pieceOf('modexp15');
  assert.equal(validParam(modexp, 5, 7), true);
  assert.equal(validParam(modexp, 5, 3), false);
  assert.equal(validParam(modexp, 5, 5), false);
});

test('pieces without a parameter accept only undefined', () => {
  assert.equal(validParam(pieceOf('H'), 1, undefined), true);
  assert.equal(validParam(pieceOf('H'), 1, 0), false);
  assert.equal(validParam(pieceOf('H'), 1, 'x'), false);
});

test('drawer keeps the order of 3 to 6 distinct known ids and is frozen', () => {
  const result = drawer(['H', 'CNOT', 'X']);
  assert.deepEqual(result.map((piece) => piece.id), ['H', 'CNOT', 'X']);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result[0]), true);
});

test('drawer rejects wrong sizes, duplicates, unknown ids and non-lists', () => {
  assert.equal(drawer(['H', 'X']), null);
  assert.equal(drawer(['H', 'X', 'Y', 'Z', 'S', 'T', 'CZ']), null);
  assert.equal(drawer(['H', 'H', 'X']), null);
  assert.equal(drawer(['H', 'nope', 'X']), null);
  assert.equal(drawer(['H', 3, 'X']), null);
  assert.equal(drawer('HXY'), null);
  assert.equal(drawer(null), null);
});

test('drawer of the full set is null', () => {
  assert.equal(drawer([...PIECES.keys()]), null);
});
