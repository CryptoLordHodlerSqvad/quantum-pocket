import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isFinished } from '../../src/state/progress.js';
import {
  progressFileText,
  readProgressFile,
  progressPlace,
} from '../../src/state/progress-file.js';

const chapter = JSON.parse(
  await readFile(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'),
);

const base = {
  version: 1,
  chapter: 'ch01',
  snapshot: {
    stage: 'predict',
    hypothesis: 'planck',
    prediction: 1.2,
    tried: ['wien'],
    temperature: 1500,
    challenges: ['micron'],
    bench: { source: 'cavity', detector: 'thermopile' },
    finished: false,
  },
  notebook: { found: ['ch01/beckmann'], seen: ['ch01/beckmann'] },
};

const withEdit = (edit) => {
  const file = { game: 'quantum-pocket', ...structuredClone(base) };
  edit(file);
  return JSON.stringify(file);
};

const invalid = (text) =>
  assert.deepEqual(readProgressFile(text, chapter), { ok: false, reason: 'invalid' });

test('round trip keeps the progress and writes the game name', () => {
  const text = progressFileText(base);
  assert.ok(text.includes('"game": "quantum-pocket"'));
  assert.deepEqual(readProgressFile(text, chapter), { ok: true, progress: base });
});

test('rejects text that is not a small JSON object', () => {
  invalid('x'.repeat(16385));
  invalid('not json');
  invalid('null');
  invalid('[]');
  invalid('42');
});

test('rejects a wrong game, chapter or version', () => {
  invalid(withEdit((file) => delete file.game));
  invalid(withEdit((file) => (file.game = 'other')));
  invalid(withEdit((file) => (file.chapter = 'ch02')));
  for (const version of [0, '1', 1.5]) {
    invalid(withEdit((file) => (file.version = version)));
  }
});

test('rejects unknown keys at the top level and in the snapshot', () => {
  invalid(withEdit((file) => (file.admin = true)));
  invalid(withEdit((file) => (file.snapshot.extra = 1)));
});

test('rejects unknown ids and out of range values in the snapshot', () => {
  invalid(withEdit((file) => (file.snapshot.stage = 'nowhere')));
  invalid(withEdit((file) => (file.snapshot.hypothesis = 'einstein')));
  invalid(withEdit((file) => (file.snapshot.tried = ['wien', 'wien'])));
  invalid(withEdit((file) => (file.snapshot.tried = ['x'])));
  invalid(withEdit((file) => (file.snapshot.prediction = 'maybe')));
  invalid(withEdit((file) => (file.snapshot.prediction = 99)));
  invalid(withEdit((file) => (file.snapshot.temperature = 99999)));
  invalid(withEdit((file) => (file.snapshot.challenges = ['x'])));
  invalid(withEdit((file) => (file.snapshot.bench = { source: 'lamp' })));
  invalid(withEdit((file) => (file.snapshot.bench = { roof: 'cavity' })));
});

test('a prototype key in bench is rejected and does not reach the prototype', () => {
  const text =
    '{"game":"quantum-pocket","version":1,"chapter":"ch01","snapshot":{"stage":"read","hypothesis":null,"tried":[],"temperature":null,"challenges":[],"bench":{"__proto__":"cavity"}}}';
  invalid(text);
  assert.equal(({}).cavity, undefined);
  assert.equal(Object.prototype.source, undefined);
});

test('rejects a notebook with unknown ids or extra keys', () => {
  invalid(withEdit((file) => (file.notebook.found = ['x'])));
  invalid(withEdit((file) => (file.notebook.extra = [])));
});

test('a newer version is reported as newer', () => {
  assert.deepEqual(readProgressFile(withEdit((file) => (file.version = 2)), chapter), {
    ok: false,
    reason: 'newer',
  });
});

test('a legacy file of a finished chapter is done', () => {
  const legacy = withEdit((file) => {
    file.snapshot.stage = 'history';
    delete file.snapshot.finished;
  });
  const result = readProgressFile(legacy, chapter);
  assert.equal(result.ok, true);
  assert.equal(isFinished(result.progress.snapshot), true);
  assert.deepEqual(progressPlace(result.progress.snapshot), { done: true });
});

test('a line prediction and a null prediction are accepted', () => {
  for (const prediction of ['line', null]) {
    const text = withEdit((file) => (file.snapshot.prediction = prediction));
    const result = readProgressFile(text, chapter);
    assert.equal(result.ok, true);
    assert.equal(result.progress.snapshot.prediction, prediction);
  }
});

test('a file without bench and notebook is accepted without a notebook', () => {
  const result = readProgressFile(
    withEdit((file) => {
      delete file.snapshot.bench;
      delete file.notebook;
    }),
    chapter,
  );
  assert.equal(result.ok, true);
  assert.equal('notebook' in result.progress, false);
});

test('progressPlace counts the steps of the chapter', () => {
  assert.deepEqual(progressPlace(null), { done: false, n: 1, total: 3 });
  assert.deepEqual(progressPlace({ ...base.snapshot, stage: 'bench', finished: false }), {
    done: false,
    n: 2,
    total: 3,
  });
});

test('rejects a bench with an instrument in a slot that is not its own', () => {
  invalid(withEdit((file) => (file.snapshot.bench = { source: 'thermopile' })));
  invalid(withEdit((file) => (file.snapshot.bench = { source: 'thermopile', detector: 'cavity' })));
  invalid(withEdit((file) => (file.snapshot.bench = { detector: 'cavity' })));
});
