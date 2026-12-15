import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeLooks } from '../../src/render/bench-layout.js';

test('placeLooks shows placed instruments as mounted and empty places as ghosts', () => {
  assert.deepEqual(placeLooks({ source: 'cavity' }, ['source', 'detector']), {
    source: 'mounted',
    detector: 'ghost',
  });
});

test('placeLooks ignores slots that are not in places', () => {
  assert.deepEqual(placeLooks({ sample: 'x' }, ['source']), { source: 'ghost' });
});

test('placeLooks returns an empty object for no places', () => {
  assert.deepEqual(placeLooks({}, []), {});
});
