import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawingSize } from '../../src/render/drawing-size.js';
import { createOnDemand } from '../../src/render/on-demand.js';
import { createTracker } from '../../src/render/tracker.js';

test('drawingSize caps the device ratio at 2', () => {
  assert.deepEqual(drawingSize(400, 800, 3), { width: 800, height: 1600 });
});

test('drawingSize caps the pixel budget', () => {
  assert.deepEqual(drawingSize(1000, 1000, 3), { width: 1224, height: 1224 });
});

test('drawingSize keeps a small canvas at its css size', () => {
  assert.deepEqual(drawingSize(300, 600, 1), { width: 300, height: 600 });
});

function fakeEnv({ hidden = false } = {}) {
  const callbacks = [];
  const listeners = [];
  const doc = {
    hidden,
    addEventListener: (type, listener) => listeners.push({ type, listener }),
  };
  const raf = (callback) => callbacks.push(callback);
  const flush = () => callbacks.splice(0).forEach((callback) => callback());
  return { doc, raf, flush, callbacks, listeners };
}

test('on-demand draws one frame per flush', () => {
  const env = fakeEnv();
  let draws = 0;
  const onDemand = createOnDemand({ draw: () => (draws += 1), raf: env.raf, doc: env.doc });
  onDemand.requestRender();
  onDemand.requestRender();
  assert.equal(env.callbacks.length, 1);
  env.flush();
  assert.equal(draws, 1);
  assert.equal(onDemand.frames(), 1);
});

test('on-demand draws nothing while the document is hidden', () => {
  const env = fakeEnv({ hidden: true });
  let draws = 0;
  const onDemand = createOnDemand({ draw: () => (draws += 1), raf: env.raf, doc: env.doc });
  onDemand.requestRender();
  env.flush();
  assert.equal(draws, 0);
  assert.equal(onDemand.frames(), 0);
});

test('on-demand requests a frame when the document becomes visible', () => {
  const env = fakeEnv({ hidden: true });
  let draws = 0;
  createOnDemand({ draw: () => (draws += 1), raf: env.raf, doc: env.doc });
  const onVisibility = env.listeners.find(({ type }) => type === 'visibilitychange').listener;
  env.doc.hidden = false;
  onVisibility();
  env.flush();
  assert.equal(draws, 1);
});

test('tracker disposes each resource once even when disposeAll repeats', () => {
  const tracker = createTracker();
  const disposed = [];
  tracker.track({ dispose: () => disposed.push('a') });
  tracker.track({ dispose: () => disposed.push('b') });
  tracker.disposeAll();
  tracker.disposeAll();
  assert.deepEqual(disposed, ['a', 'b']);
});
