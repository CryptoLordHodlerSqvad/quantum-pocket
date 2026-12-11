import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BENCH_HALF_WIDTH, fitScale, placeLooks } from '../../src/render/bench-layout.js';

test('fitScale is 1 when the bench already fits', () => {
  assert.equal(fitScale(2, 1.2), 1);
});

test('fitScale shrinks the bench to the visible half width', () => {
  assert.ok(Math.abs(fitScale(1, 1.2) - 1.2 / BENCH_HALF_WIDTH) < 1e-12);
});

test('fitScale falls back to 1 for a non-finite or non-positive aspect', () => {
  assert.equal(fitScale(0, 1.2), 1);
  assert.equal(fitScale(NaN, 1.2), 1);
});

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
