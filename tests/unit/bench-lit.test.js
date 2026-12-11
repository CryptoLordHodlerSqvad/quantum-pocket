import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeLooks } from '../../src/render/bench-layout.js';

test('placeLooks lights an empty place listed in lit', () => {
  assert.deepEqual(placeLooks({}, ['source', 'detector'], ['source']), {
    source: 'lit',
    detector: 'ghost',
  });
});

test('placeLooks keeps a mounted place mounted even when lit', () => {
  assert.deepEqual(placeLooks({ source: 'cavity' }, ['source'], ['source']), { source: 'mounted' });
});

test('placeLooks ignores lit places that are not in places', () => {
  assert.deepEqual(placeLooks({}, ['source'], ['sample']), { source: 'ghost' });
});
