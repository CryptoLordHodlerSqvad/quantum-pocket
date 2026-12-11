import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HOME_YAW,
  blend,
  easeOut,
  homeView,
  isChanged,
  pinch,
  turn,
  viewState,
} from '../../src/ui/bench-view.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('homeView returns the start view as a fresh object', () => {
  const home = homeView();
  assert.deepEqual(home, { yaw: HOME_YAW, zoom: 1, x: 0, y: 0 });
  assert.notEqual(homeView(), homeView());
});

test('turn adds 0.4 degrees per pixel', () => {
  near(turn(homeView(), 100).yaw, HOME_YAW + 40);
});

test('turn clamps at the limits and comes back at once on a sign change', () => {
  const atMax = turn(homeView(), 1000);
  assert.equal(atMax.yaw, 70);
  assert.equal(turn(atMax, -10).yaw, 66);
  assert.equal(turn(turn(homeView(), -1000), 10).yaw, -66);
  assert.equal(turn(homeView(), -1000).yaw, -70);
});

test('pinch on the centre doubles the zoom and crops a quarter per side', () => {
  const view = pinch(homeView(), 2, 0.5, 0.5);
  assert.equal(view.zoom, 2);
  assert.equal(view.x, 0.25);
  assert.equal(view.y, 0.25);
});

test('pinch on the top-left corner keeps x and y at 0', () => {
  const view = pinch(homeView(), 2, 0, 0);
  assert.equal(view.x, 0);
  assert.equal(view.y, 0);
});

test('pinch clamps zoom to 1 and 2.5', () => {
  const max = pinch(homeView(), 10, 0.5, 0.5);
  assert.equal(max.zoom, 2.5);
  const min = pinch(homeView(), 0.1, 0.5, 0.5);
  assert.equal(min.zoom, 1);
  assert.equal(min.x, 0);
  assert.equal(min.y, 0);
});

test('pinch keeps x and y inside the visible frame', () => {
  for (const ratio of [0.5, 1.5, 2, 4, 10]) {
    for (const u of [0, 0.3, 1]) {
      for (const v of [0, 0.3, 1]) {
        let view = homeView();
        for (let step = 0; step < 3; step++) view = pinch(view, ratio, u, v);
        const max = 1 - 1 / view.zoom;
        assert.ok(view.x >= 0 && view.x <= max, `x ${view.x} outside [0, ${max}]`);
        assert.ok(view.y >= 0 && view.y <= max, `y ${view.y} outside [0, ${max}]`);
      }
    }
  }
});

test('isChanged uses 2 degrees of yaw and zoom 1.05 as thresholds', () => {
  const home = homeView();
  assert.equal(isChanged(home), false);
  assert.equal(isChanged(turn(home, 5)), true);
  assert.equal(isChanged(turn(home, 4)), false);
  assert.equal(isChanged({ ...home, zoom: 1.05 }), true);
});

test('blend returns the endpoints at k 0 and 1', () => {
  const home = homeView();
  const other = { yaw: 10, zoom: 2, x: 0.2, y: 0.1 };
  assert.deepEqual(blend(home, other, 0), home);
  assert.deepEqual(blend(home, other, 1), other);
});

test('easeOut maps 0, 0.5 and 1 to 0, 0.875 and 1', () => {
  assert.equal(easeOut(0), 0);
  assert.equal(easeOut(0.5), 0.875);
  assert.equal(easeOut(1), 1);
});

test('viewState rounds the readable values of the home view', () => {
  assert.deepEqual(viewState(homeView()), { yaw: -34.4, pitch: 31.5, zoom: 1, changed: false });
});
