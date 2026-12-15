import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawCurves, createThumbDraw } from '../../src/ui/details/curve-draw.js';

function fakeGroup() {
  const classes = new Set();
  const listeners = {};
  return {
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      has: (name) => classes.has(name),
      get size() {
        return classes.size;
      },
    },
    addEventListener: (type, listener) => {
      listeners[type] = listener;
    },
    listeners,
  };
}

function fakeSvg(group = fakeGroup()) {
  return { group, querySelector: (selector) => (selector === '.chart-curves' ? group : null) };
}

function fakeWindow() {
  const observers = [];
  class FakeIntersectionObserver {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.observed = [];
      this.disconnected = false;
      observers.push(this);
    }

    observe(node) {
      this.observed.push(node);
    }

    disconnect() {
      this.disconnected = true;
    }
  }
  return { IntersectionObserver: FakeIntersectionObserver, observers };
}

test('drawCurves starts the draw class and clears the wait class', () => {
  const svg = fakeSvg();
  svg.group.classList.add('chart-wait');
  drawCurves(svg);
  assert.equal(svg.group.classList.has('chart-draw'), true);
  assert.equal(svg.group.classList.has('chart-wait'), false);
});

test('drawCurves removes the draw class when the animation ends', () => {
  const svg = fakeSvg();
  drawCurves(svg);
  svg.group.listeners.animationend();
  assert.equal(svg.group.classList.has('chart-draw'), false);
});

test('drawCurves on an svg without the curve group does not throw', () => {
  assert.doesNotThrow(() => drawCurves({ querySelector: () => null }));
});

test('observe without IntersectionObserver leaves the group unclassed', () => {
  const svg = fakeSvg();
  createThumbDraw({ win: {} }).observe(svg, 'a');
  assert.equal(svg.group.classList.size, 0);
});

test('observe waits until the svg is at least 60% visible', () => {
  const win = fakeWindow();
  const svg = fakeSvg();
  createThumbDraw({ win }).observe(svg, 'a');
  const [observer] = win.observers;
  assert.equal(svg.group.classList.has('chart-wait'), true);
  assert.equal(observer.options.threshold, 0.6);
  assert.deepEqual(observer.observed, [svg]);

  observer.callback([{ isIntersecting: false }]);
  assert.equal(svg.group.classList.has('chart-wait'), true);
  assert.equal(svg.group.classList.has('chart-draw'), false);
  assert.equal(observer.disconnected, false);

  observer.callback([{ isIntersecting: true }]);
  assert.equal(svg.group.classList.has('chart-draw'), true);
  assert.equal(svg.group.classList.has('chart-wait'), false);
  assert.equal(observer.disconnected, true);
});

test('observe does not replay a curve already drawn for the same key', () => {
  const win = fakeWindow();
  const draw = createThumbDraw({ win });
  const first = fakeSvg();
  draw.observe(first, 'a');
  win.observers[0].callback([{ isIntersecting: true }]);

  const second = fakeSvg();
  draw.observe(second, 'a');
  assert.equal(second.group.classList.size, 0);
  assert.equal(win.observers.length, 1);

  draw.observe(fakeSvg(), 'b');
  assert.equal(win.observers.length, 2);
});
