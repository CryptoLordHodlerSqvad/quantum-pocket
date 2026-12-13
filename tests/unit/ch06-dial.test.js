import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDial } from '../../src/ui/ch06-dial.js';

function fakeElement(tag) {
  return {
    tag,
    attributes: {},
    children: [],
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
  };
}

const doc = { createElementNS: (_ns, tag) => fakeElement(tag) };
const MARKED = [45, 90, 135];

function start() {
  const dial = createDial(doc, MARKED);
  const arm = dial.element.children.find((node) => node.attributes.class === 'ch06-arm');
  const head = dial.element.children.find((node) => node.attributes.class === 'ch06-head');
  return { dial, arm, head };
}

const endOf = (node) => ({ x: node.attributes.x2, y: node.attributes.y2 });
const centreOf = (node) => ({ x: node.attributes.cx, y: node.attributes.cy });

test('the dial is decorative, hidden from assistive tech and sized by its viewBox', () => {
  const { dial } = start();
  assert.equal(dial.element.tag, 'svg');
  assert.equal(dial.element.getAttribute('aria-hidden'), 'true');
  assert.equal(dial.element.getAttribute('viewBox'), '0 0 96 56');
});

test('the dial draws one tick per marked angle', () => {
  const { dial } = start();
  const ticks = dial.element.children.filter((node) => node.attributes.class === 'ch06-tick');
  assert.equal(ticks.length, 3);
});

test('place(0) puts the arm end on the forward direction at the right', () => {
  const { dial, arm, head } = start();
  dial.place(0);
  assert.deepEqual(endOf(arm), { x: '88.0', y: '48.0' });
  assert.deepEqual(centreOf(head), { x: '88.0', y: '48.0' });
});

test('place(90) points the arm up the screen', () => {
  const { dial, arm } = start();
  dial.place(90);
  assert.deepEqual(endOf(arm), { x: '48.0', y: '8.0' });
});

test('place(180) points the arm back to the left', () => {
  const { dial, arm } = start();
  dial.place(180);
  assert.deepEqual(endOf(arm), { x: '8.0', y: '48.0' });
});

test('place(45) puts the arm end on the 45 degree tick', () => {
  const { dial, arm, head } = start();
  dial.place(45);
  assert.deepEqual(endOf(arm), { x: '76.3', y: '19.7' });
  assert.deepEqual(centreOf(head), { x: '76.3', y: '19.7' });
});

test('the dial css has the dial and arm rules', () => {
  const css = readFileSync(new URL('../../css/compton.css', import.meta.url), 'utf8');
  assert.match(css, /\.ch06-dial\s*\{/);
  assert.match(css, /\.ch06-arm\s*\{/);
});

test('the readout row wraps and the readout text takes its own line when large', () => {
  const css = readFileSync(new URL('../../css/compton.css', import.meta.url), 'utf8');
  const row = css.match(/\.ch06-readout\s*\{[^}]*\}/)?.[0] ?? '';
  const value = css.match(/\.ch06-readout #explore-value\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(row, /flex-wrap:\s*wrap/);
  assert.match(value, /flex:\s*1 1 10em/);
  assert.match(value, /min-width:\s*0/);
});
