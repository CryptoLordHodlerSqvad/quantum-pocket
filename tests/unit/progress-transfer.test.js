import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { progressSection } from '../../src/ui/progress-transfer.js';
import { progressFileText, readProgressFile } from '../../src/state/progress-file.js';

const chapter = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));

class FakeElement {
  constructor(tag) {
    this.tagName = tag;
    this.id = '';
    this.className = '';
    this.textContent = '';
    this.children = [];
    this.attributes = {};
    this.handlers = {};
    this.hidden = false;
    this.tabIndex = 0;
    this.value = 'picked';
    this.type = '';
    this.accept = '';
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  addEventListener(type, handler) {
    this.handlers[type] = handler;
  }

  click() {
    this.handlers.click?.();
  }

  focus() {
    doc.focused = this;
  }
}

const doc = {
  focused: null,
  createElement: (tag) => new FakeElement(tag),
};

const t = (key, options) => (options?.params ? `${key} ${JSON.stringify(options.params)}` : key);

const stage = (name) => ({
  version: 1,
  chapter: 'ch01',
  snapshot: { stage: name, hypothesis: null, tried: [], temperature: null, challenges: [] },
});

function fileOf(text, size = text.length) { return { size, text: async () => text }; }

function setup(current = stage('bench')) {
  const calls = { downloads: [], replaced: [] };
  const transfer = {
    chapter,
    current: () => current,
    replace: (progress) => calls.replaced.push(progress),
  };
  const download = (name, text) => calls.downloads.push({ name, text });
  const root = progressSection({ doc, t, transfer, download });
  const byId = (id) => find(root, id);
  return { root, byId, calls };
}

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return null;
}

function choose(byId, file) {
  const input = byId('progress-file');
  input.files = [file];
  return input.handlers.change();
}

test('progressSection builds the ids and classes in order', () => {
  const { root } = setup();
  assert.equal(root.className, 'progress-section');
  assert.deepEqual(
    root.children.map((c) => `${c.tagName}${c.id ? '#' + c.id : ''}${c.className ? '.' + c.className : ''}`),
    [
      'p.settings-label',
      'p.settings-note',
      'div#progress-actions.progress-pair',
      'input#progress-file.visually-hidden',
      'div#progress-confirm.progress-confirm',
      'p#progress-status.settings-note',
      'p#progress-alert.settings-note',
    ],
  );
  const byId = (id) => find(root, id);
  const input = byId('progress-file');
  assert.equal(input.type, 'file');
  assert.equal(input.accept, '.json,application/json');
  assert.equal(input.attributes['aria-hidden'], 'true');
  assert.equal(input.tabIndex, -1);
  assert.equal(byId('progress-confirm').hidden, true);
  assert.equal(byId('progress-question').tabIndex, -1);
  assert.equal(byId('progress-question').textContent, 'progress.confirm');
  assert.equal(byId('progress-status').attributes.role, 'status');
  assert.equal(byId('progress-alert').attributes.role, 'alert');
  assert.equal(byId('progress-status').textContent, '');
  assert.equal(byId('progress-alert').textContent, '');
});

test('save downloads a dated file and reports it', () => {
  const { byId, calls } = setup();
  byId('progress-save').click();
  assert.equal(calls.downloads.length, 1);
  assert.match(calls.downloads[0].name, /^quantum-pocket-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(readProgressFile(calls.downloads[0].text, chapter).ok, true);
  assert.equal(byId('progress-status').textContent, 'progress.saved');
});

test('load empties the input value and opens the picker', () => {
  const { byId } = setup();
  const input = byId('progress-file');
  let opened = 0;
  input.handlers.click = () => opened++;
  byId('progress-load').click();
  assert.equal(input.value, '');
  assert.equal(opened, 1);
});

test('an oversized file is refused without reading it', async () => {
  const { byId, calls } = setup();
  let read = false;
  const file = { size: 16385, text: async () => ((read = true), '') };
  await choose(byId, file);
  assert.equal(byId('progress-alert').textContent, 'progress.invalid');
  assert.equal(read, false);
  assert.equal(byId('progress-confirm').hidden, true);
  byId('progress-replace').click();
  assert.deepEqual(calls.replaced, []);
});

test('bad content gives the matching alert and never replaces', async () => {
  const cases = [
    [fileOf('not json'), 'progress.invalid'],
    [fileOf(JSON.stringify({ ...stage('bench'), game: 'quantum-pocket', version: 2 })), 'progress.newer'],
    [{ size: 10, text: () => Promise.reject(new Error('gone')) }, 'progress.invalid'],
  ];
  for (const [file, key] of cases) {
    const { byId, calls } = setup();
    await choose(byId, file);
    assert.equal(byId('progress-alert').textContent, key);
    assert.equal(byId('progress-confirm').hidden, true);
    byId('progress-replace').click();
    assert.deepEqual(calls.replaced, []);
  }
});

test('a valid file asks first, cancel keeps progress, replace applies it', async () => {
  const finished = stage('history');
  const text = progressFileText(finished);
  const { byId, calls } = setup();
  await choose(byId, fileOf(text));
  assert.equal(byId('progress-actions').hidden, true);
  assert.equal(byId('progress-confirm').hidden, false);
  assert.match(byId('progress-compare').textContent, /progress\.done/);
  assert.match(byId('progress-compare').textContent, /progress\.step/);
  assert.equal(doc.focused, byId('progress-question'));

  byId('progress-cancel').click();
  assert.equal(byId('progress-confirm').hidden, true);
  assert.equal(byId('progress-actions').hidden, false);
  assert.equal(doc.focused, byId('progress-load'));
  assert.deepEqual(calls.replaced, []);

  await choose(byId, fileOf(text));
  byId('progress-replace').click();
  assert.equal(calls.replaced.length, 1);
  assert.deepEqual(calls.replaced[0], readProgressFile(text, chapter).progress);
});

test('a tap on save clears the alert', async () => {
  const { byId } = setup();
  await choose(byId, fileOf('not json'));
  assert.equal(byId('progress-alert').textContent, 'progress.invalid');
  byId('progress-save').click();
  assert.equal(byId('progress-alert').textContent, '');
});
