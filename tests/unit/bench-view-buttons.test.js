import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIEW_BUTTONS, createViewButtons } from '../../src/ui/bench-view-buttons.js';
import { homeView, viewLimits, YAW_MAX, ZOOM_MAX } from '../../src/ui/bench-view.js';

const LABELS = {
  group: 'Bench view',
  left: 'Turn left',
  right: 'Turn right',
  out: 'Zoom out',
  in: 'Zoom in',
  reset: 'Reset view',
};

function fakeElement(tag) {
  const listeners = {};
  return {
    tag,
    attributes: {},
    children: [],
    listeners,
    className: '',
    textContent: '',
    hidden: false,
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(type, fn) {
      listeners[type] = fn;
    },
    dispatch(type, event = { stopPropagation() {} }) {
      listeners[type]?.(event);
    },
  };
}

function fakeDocument() {
  return {
    createElement: fakeElement,
    createElementNS(_ns, tag) {
      return fakeElement(tag);
    },
  };
}

function setup() {
  const pressed = [];
  const views = createViewButtons(fakeDocument(), LABELS, (kind) => pressed.push(kind));
  const group = views.element;
  const [left, out, right, zoomIn, reset] = group.children;
  return { views, group, left, out, right, zoomIn, reset, pressed };
}

function svgOf(button) {
  return button.children.find((node) => node.tag === 'svg');
}

test('the group is labelled and holds five buttons in order', () => {
  const { group, left, out, right, zoomIn, reset } = setup();
  assert.equal(group.className, 'bench-view');
  assert.equal(group.attributes.role, 'group');
  assert.equal(group.attributes['aria-label'], 'Bench view');
  assert.deepEqual(
    group.children.map((b) => b.attributes['data-view']),
    ['left', 'out', 'right', 'in', 'reset'],
  );
  assert.deepEqual(
    [left, out, right, zoomIn, reset].map((b) => b.attributes['aria-label']),
    ['Turn left', 'Zoom out', 'Turn right', 'Zoom in', 'Reset view'],
  );
  for (const button of group.children) assert.equal(button.type, 'button');
});

test('every button holds a hidden svg', () => {
  const { left, out, right, zoomIn, reset } = setup();
  for (const button of [left, out, right, zoomIn, reset]) {
    assert.equal(svgOf(button).attributes['aria-hidden'], 'true');
    assert.equal(svgOf(button).attributes['stroke'], 'currentColor');
  }
  assert.equal(reset.hidden, true);
});

test('a click on in calls onPress with its kind', () => {
  const { zoomIn, pressed } = setup();
  zoomIn.dispatch('click');
  assert.deepEqual(pressed, ['in']);
});

test('at home the zoom-out and reset are limited or hidden', () => {
  const { views, out, zoomIn, reset, pressed } = setup();
  views.update(homeView());
  assert.equal(out.attributes['aria-disabled'], 'true');
  assert.equal(zoomIn.attributes['aria-disabled'], 'false');
  assert.equal(reset.hidden, true);
  out.dispatch('click');
  assert.deepEqual(pressed, []);
});

test('at the yaw and zoom limits the turn-right and zoom-in are disabled', () => {
  const { views, right, zoomIn, reset, pressed } = setup();
  views.update({ yaw: YAW_MAX, pitch: 0, zoom: ZOOM_MAX, x: 0, y: 0 });
  assert.equal(right.attributes['aria-disabled'], 'true');
  assert.equal(zoomIn.attributes['aria-disabled'], 'true');
  assert.equal(reset.hidden, false);
  zoomIn.dispatch('click');
  assert.deepEqual(pressed, []);
});

test('the group pointerdown stops propagation', () => {
  const { group } = setup();
  let stopped = false;
  group.dispatch('pointerdown', { stopPropagation: () => (stopped = true) });
  assert.equal(stopped, true);
});

test('turn, zoom and reset icons share one 24 px size and stroke, with no text sign (#229)', () => {
  const { group } = setup();
  const svgs = group.children.map(svgOf);
  for (const svg of svgs) {
    assert.equal(svg.attributes.width, '24');
    assert.equal(svg.attributes.height, '24');
    assert.equal(svg.attributes['stroke-width'], svgs[0].attributes['stroke-width']);
  }
  for (const button of group.children) assert.equal(button.textContent, '');
});

test('every limited kind has a button with a step, and reset has none', () => {
  const kinds = Object.keys(viewLimits(homeView()));
  for (const kind of kinds) assert.equal(typeof VIEW_BUTTONS.find((spec) => spec.kind === kind).step, 'function');
  assert.equal(VIEW_BUTTONS.find((spec) => spec.kind === 'reset').step, undefined);
  assert.equal(VIEW_BUTTONS.length, kinds.length + 1);
});
