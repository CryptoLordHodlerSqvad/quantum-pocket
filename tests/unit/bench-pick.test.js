import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TAP_PX, ndcToScreen, padRect, pickPlace, rectOf } from '../../src/render/bench-pick.js';

test('ndcToScreen maps the centre and the top-left corner', () => {
  const frame = { left: 10, top: 20, width: 200, height: 100 };
  assert.deepEqual(ndcToScreen([0, 0], frame), [110, 70]);
  assert.deepEqual(ndcToScreen([-1, 1], frame), [10, 20]);
});

test('rectOf returns the smallest rect containing the points', () => {
  assert.deepEqual(rectOf([[3, 4], [1, 8]]), { left: 1, top: 4, right: 3, bottom: 8 });
});

test('padRect grows a small rect to the minimum around its centre', () => {
  assert.equal(MIN_TAP_PX, 48);
  assert.deepEqual(padRect({ left: 0, top: 0, right: 20, bottom: 100 }), {
    left: -14,
    top: 0,
    right: 34,
    bottom: 100,
  });
});

test('padRect leaves a rect larger than the minimum unchanged', () => {
  const big = { left: 0, top: 0, right: 60, bottom: 50 };
  assert.deepEqual(padRect(big), big);
});

test('pickPlace returns the nearest-centre place among overlapping rects', () => {
  const rects = {
    a: { left: 0, top: 0, right: 100, bottom: 100 },
    b: { left: 80, top: 0, right: 180, bottom: 100 },
  };
  assert.equal(pickPlace(rects, 10, 50), 'a');
  assert.equal(pickPlace(rects, 95, 50), 'b');
  assert.equal(pickPlace(rects, 85, 50), 'a');
  assert.equal(pickPlace(rects, 0, 0), 'a');
  assert.equal(pickPlace(rects, 200, 50), null);
  assert.equal(pickPlace({}, 1, 1), null);
});
