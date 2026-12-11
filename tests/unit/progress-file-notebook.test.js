import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readProgressFile } from '../../src/state/progress-file.js';

const chapter = JSON.parse(
  await readFile(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'),
);

const fileWithFound = (found) =>
  `{"game":"quantum-pocket","version":1,"chapter":"ch01","snapshot":{"stage":"bench","hypothesis":"planck","prediction":null,"tried":[],"finished":false,"temperature":1500,"challenges":[],"bench":{}},"notebook":{"found":${found},"seen":[]}}`;

test('a notebook with the exported page ids is accepted and kept', () => {
  const result = readProgressFile(
    fileWithFound('["ch01/beckmann","ch01/rock-salt-plate"]'),
    chapter,
  );
  assert.equal(result.ok, true);
  assert.deepEqual(result.progress.notebook, {
    found: ['ch01/beckmann', 'ch01/rock-salt-plate'],
    seen: [],
  });
  assert.deepEqual(result.progress.snapshot.bench, {});
});

test('a notebook with bare anecdote ids is invalid', () => {
  assert.deepEqual(readProgressFile(fileWithFound('["beckmann"]'), chapter), {
    ok: false,
    reason: 'invalid',
  });
});

test('a notebook page of another chapter is invalid', () => {
  assert.deepEqual(readProgressFile(fileWithFound('["ch02/beckmann"]'), chapter), {
    ok: false,
    reason: 'invalid',
  });
});
