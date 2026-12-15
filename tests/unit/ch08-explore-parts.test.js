import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  orbitalRows,
  shellText,
  turnRow,
  updateRows,
} from '../../src/ui/ch08-explore-parts.js';

const t = (key, options) => `${key}${JSON.stringify(options?.params ?? {})}`;

function fakeElement(tag) {
  const classes = new Set();
  const listeners = new Map();
  return {
    tag,
    id: '',
    className: '',
    textContent: '',
    attributes: {},
    children: [],
    dataset: {},
    style: {},
    hidden: false,
    value: '',
    classList: {
      toggle(name, force) {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains: (name) => classes.has(name),
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    setAttributeNS(_ns, name, value) {
      this.attributes[name] = value;
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes;
    },
    addEventListener(type, listener) {
      listeners.set(type, listener);
    },
    click() {
      listeners.get('click')?.();
    },
  };
}

function fakeDocument() {
  return {
    documentElement: { lang: 'en' },
    createElementNS: (_ns, tag) => fakeElement(tag),
    createElement: (tag) => fakeElement(tag),
  };
}

function find(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.children) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}

const byId = (root, id) => find(root, (node) => node.id === id);

test('turn row holds left, slice and right in order, slice unpressed', () => {
  const doc = fakeDocument();
  const { element, slice } = turnRow(doc, t, { onTurn: () => {}, onSlice: () => {} });
  assert.deepEqual(
    element.children.map((node) => node.id),
    ['explore-turn-left', 'explore-slice', 'explore-turn-right'],
  );
  assert.equal(slice.attributes['aria-pressed'], 'false');
});

test('turn row taps call onTurn(-1), onSlice, onTurn(1)', () => {
  const calls = [];
  const doc = fakeDocument();
  const { element } = turnRow(doc, t, {
    onTurn: (sign) => calls.push(['turn', sign]),
    onSlice: () => calls.push(['slice']),
  });
  byId(element, 'explore-turn-left').click();
  byId(element, 'explore-slice').click();
  byId(element, 'explore-turn-right').click();
  assert.deepEqual(calls, [['turn', -1], ['slice'], ['turn', 1]]);
});

test('1s: only n-more can be taken, the values are 1, 0, 0', () => {
  const doc = fakeDocument();
  const { element, rows } = orbitalRows(doc, t, () => {});
  const orbital = { n: 1, l: 0, m: 0 };
  updateRows(rows, orbital);
  assert.equal(byId(element, 'explore-n-less').attributes['aria-disabled'], 'true');
  assert.equal(byId(element, 'explore-n-more').attributes['aria-disabled'], 'false');
  for (const id of ['explore-l-less', 'explore-l-more', 'explore-m-less', 'explore-m-more']) {
    assert.equal(byId(element, id).attributes['aria-disabled'], 'true', id);
  }
  assert.equal(rows.n.value.textContent, '1');
  assert.equal(rows.l.value.textContent, '0');
  assert.equal(rows.m.value.textContent, '0');
});

test('4f: all three more buttons open, all three less buttons open', () => {
  const doc = fakeDocument();
  const { element, rows } = orbitalRows(doc, t, () => {});
  updateRows(rows, { n: 4, l: 3, m: 3 });
  for (const key of ['n', 'l', 'm']) {
    assert.equal(byId(element, `explore-${key}-more`).attributes['aria-disabled'], 'true', key);
    assert.equal(byId(element, `explore-${key}-less`).attributes['aria-disabled'], 'false', key);
  }
});

test('a tap on l-more calls onStep("l", 1)', () => {
  const calls = [];
  const doc = fakeDocument();
  const { element } = orbitalRows(doc, t, (key, delta) => calls.push([key, delta]));
  byId(element, 'explore-l-more').click();
  assert.deepEqual(calls, [['l', 1]]);
});

test('shellText without radii says there is no empty shell', () => {
  assert.equal(
    shellText(t, 'en', '1s', []),
    `ch08.explore.noShell${JSON.stringify({ name: '1s' })}`,
  );
});

test('shellText lists the radii without decimals', () => {
  assert.equal(
    shellText(t, 'en', '3s', [100.7, 375.82]),
    `ch08.explore.shells${JSON.stringify({ name: '3s', count: 2, radii: '101 and 376' })}`,
  );
});

test('the chapter 8 explore screen wires the cloud and its notes', () => {
  const source = readFileSync(new URL('../../src/ui/ch08-explore.js', import.meta.url), 'utf8');
  for (const text of [
    'createCloudView',
    'ch08-points',
    'ch08-slice-note',
    'ch08-no-cloud',
    'ch08-colour',
    'cloud?.leave()',
    'temperature: null',
  ]) {
    assert.ok(source.includes(text), text);
  }
});

test('the no-cloud note is built once, so a second view keeps one paragraph', () => {
  const source = readFileSync(new URL('../../src/ui/ch08-explore.js', import.meta.url), 'utf8');
  assert.equal(source.split('ch08-no-cloud').length - 1, 1);
});

test('the orbital CSS lets the no-cloud line replace the fixed box height', () => {
  const css = readFileSync(new URL('../../css/orbitals.css', import.meta.url), 'utf8');
  for (const text of [':has(#ch08-no-cloud)', '#ch08-no-cloud { margin: 0; padding: 16px; color: var(--text);']) {
    assert.ok(css.includes(text), text);
  }
});

test('the orbital CSS has the dark box, the 48 px targets and the row layout', () => {
  const css = readFileSync(new URL('../../css/orbitals.css', import.meta.url), 'utf8');
  for (const text of ['background: var(--glass);', '.ch08-row', 'min-height: 48px']) {
    assert.ok(css.includes(text), text);
  }
});
