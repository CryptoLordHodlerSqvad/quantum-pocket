import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { voltagePicker } from '../../src/ui/ch07-voltage.js';

const chapter = JSON.parse(
  readFileSync(new URL('../../data/chapters/ch07.json', import.meta.url), 'utf8'),
);
const css = readFileSync(new URL('../../css/diffraction.css', import.meta.url), 'utf8');
const t = (key, options) => ({ key, params: options?.params ?? null });

function fakeElement(tag) {
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    style: {},
    listener: null,
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes;
    },
    addEventListener(_type, listener) {
      this.listener = listener;
    },
    click() {
      this.listener?.();
    },
  };
}

function fakeDocument() {
  return { documentElement: { lang: 'en-US' }, createElement: (tag) => fakeElement(tag) };
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children) walk(child, visit);
}

function findById(node, id) {
  const found = [];
  walk(node, (current) => {
    if (current.id === id) found.push(current);
  });
  return found[0] ?? null;
}

function setup(voltage = 54) {
  const picks = [];
  const picker = voltagePicker({
    doc: fakeDocument(),
    t,
    chapter,
    voltage,
    onPick: (value) => picks.push(value),
  });
  return { ...picker, picks, range: findById(picker.element, 'ch07-voltage') };
}

test('at creation the range shows 54 V on the sweep and the readout gives the wavelength and angle', () => {
  const { element, range } = setup();
  assert.equal(range.min, '30');
  assert.equal(range.max, '70');
  assert.equal(range.step, '2');
  assert.equal(range.value, '54');
  assert.deepEqual(range.attributes['aria-valuetext'], {
    key: 'ch07.voltage.valueText',
    params: { value: 54 },
  });
  assert.equal(findById(element, 'ch07-voltage-label').htmlFor, 'ch07-voltage');
  assert.deepEqual(findById(element, 'ch07-voltage-value').textContent, {
    key: 'ch07.voltage.value',
    params: { voltage: 54, wavelength: '1.67', angle: '50.9' },
  });
  assert.equal(findById(element, 'ch07-voltage-live').textContent, '');
});

test('taps on minus and plus and a range input pick the voltage, clamped to the sweep', () => {
  const { element, picks, range, update } = setup();
  findById(element, 'ch07-voltage-less').click();
  findById(element, 'ch07-voltage-more').click();
  range.value = '48';
  range.listener?.();
  assert.deepEqual(picks, [52, 56, 48]);
  update(30);
  findById(element, 'ch07-voltage-less').click();
  assert.deepEqual(picks, [52, 56, 48]);
  update(70);
  findById(element, 'ch07-voltage-more').click();
  assert.deepEqual(picks, [52, 56, 48]);
});

test('update with a peak writes the readout and the polite live line, keeping the same live node', () => {
  const { element, update } = setup();
  const live = findById(element, 'ch07-voltage-live');
  update(48, 55);
  const range = findById(element, 'ch07-voltage');
  assert.equal(range.value, '48');
  assert.deepEqual(findById(element, 'ch07-voltage-value').textContent, {
    key: 'ch07.voltage.value',
    params: { voltage: 48, wavelength: '1.77', angle: '55.4' },
  });
  assert.deepEqual(live.textContent, {
    key: 'ch07.phase.end',
    params: { voltage: 48, peak: 55 },
  });
  assert.equal(live.attributes['aria-live'], 'polite');
  assert.equal(findById(element, 'ch07-voltage-live'), live);
});

test('below 32.5 V the readout says there is no beam', () => {
  const { element, update } = setup();
  update(30);
  assert.deepEqual(findById(element, 'ch07-voltage-value').textContent, {
    key: 'ch07.voltage.noBeam',
    params: { voltage: 30, wavelength: '2.24', spacing: 2.15 },
  });
});

test('the minus and plus buttons keep the 44 px touch target in the stylesheet', () => {
  assert.match(css, /#ch07-voltage-less, #ch07-voltage-more \{[^}]*min-height: 48px;/);
});
