import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FRAME_MARGIN,
  MAX_SCALE,
  fitToView,
  frameView,
} from '../../src/render/bench-layout.js';

const view = { aspect: 1, halfHeight: 1, distance: 3 };

function project([x, y, z], { scale, offset: [ox, oy] }, { aspect, halfHeight, distance }) {
  const k = distance / (distance - scale * z);
  return [
    ((scale * x + ox) * k) / (halfHeight * aspect),
    ((scale * y + oy) * k) / halfHeight,
  ];
}

test('frameView centres symmetric flat corners at the margin', () => {
  const corners = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
  const frame = frameView(corners, view);
  assert.ok(Math.abs(frame.offset[0]) < 1e-9);
  assert.ok(Math.abs(frame.offset[1]) < 1e-9);
  assert.ok(Math.abs(frame.scale - FRAME_MARGIN) < 1e-6);
});

test('frameView centres a low near edge and fills the view', () => {
  const corners = [[1, 1, 0], [-1, 1, 0], [1, -1, 1], [-1, -1, 1]];
  const frame = frameView(corners, view);
  const points = corners.map((corner) => project(corner, frame, view));
  const us = points.map(([u]) => Math.abs(u));
  const vs = points.map(([, v]) => v);
  const vMin = Math.min(...vs);
  const vMax = Math.max(...vs);
  assert.ok(Math.abs(vMin + vMax) < 1e-3);
  for (const value of [...us, ...vs]) {
    assert.ok(Math.abs(value) <= FRAME_MARGIN + 1e-6);
  }
  const extent = Math.max(...us, ...vs.map(Math.abs));
  assert.ok(Math.abs(extent - FRAME_MARGIN) < 1e-3);
  assert.ok(frame.scale > fitToView(corners, view));
});

test('frameView gives MAX_SCALE for tiny corners', () => {
  assert.equal(frameView([[0.1, 0.1, 0], [-0.1, -0.1, 0]], view).scale, MAX_SCALE);
});

test('frameView falls back for invalid view or empty corners', () => {
  const fallback = { scale: 1, offset: [0, 0] };
  assert.deepEqual(frameView([[1, 0, 0]], { ...view, aspect: 0 }), fallback);
  assert.deepEqual(frameView([[1, 0, 0]], { ...view, distance: NaN }), fallback);
  assert.deepEqual(frameView([], view), fallback);
});
