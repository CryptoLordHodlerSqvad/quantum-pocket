import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { progressSection } from '../../src/ui/progress-transfer.js';
import { progressFileText } from '../../src/state/progress-file.js';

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

  focus() {}
}

const doc = { createElement: (tag) => new FakeElement(tag) };

const t = (key) => key;

const stage = { version: 1, chapter: 'ch01', snapshot: { stage: 'history', hypothesis: null, tried: [], temperature: null, challenges: [] } };

function find(node, id) {
  if (node.id === id) return node;
  for (const child of node.children) {
    const hit = find(child, id);
    if (hit) return hit;
  }
  return null;
}

function setup(replace) {
  const transfer = { chapter, current: () => stage, replace };
  const root = progressSection({ doc, t, transfer, download: () => {} });
  const byId = (id) => find(root, id);
  const text = progressFileText(stage);
  const input = byId('progress-file');
  input.files = [{ size: text.length, text: async () => text }];
  return { byId, choose: () => input.handlers.change() };
}

test('a refused replace shows progress.failed and returns to the actions', async () => {
  const { byId, choose } = setup(() => false);
  await choose();
  byId('progress-replace').click();
  assert.equal(byId('progress-alert').textContent, 'progress.failed');
  assert.equal(byId('progress-confirm').hidden, true);
  assert.equal(byId('progress-actions').hidden, false);
});

test('an accepted replace leaves the alert empty', async () => {
  const { byId, choose } = setup(() => true);
  await choose();
  byId('progress-replace').click();
  assert.equal(byId('progress-alert').textContent, '');
});

test('main.js replaceProgress reports the outcome with return false and return true', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  const line = source.split('\n').find((l) => l.includes('function replaceProgress('));
  assert.ok(line.includes('return false'));
  assert.ok(line.includes('return true'));
});

test('main.js replaceProgress reports a second replace while held as done', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  const line = source.split('\n').find((l) => l.includes('function replaceProgress('));
  assert.ok(line.includes('if (held) return true;'));
});

test('a double tap on an accepted replace leaves the alert empty', async () => {
  const { byId, choose } = setup(() => true);
  await choose();
  byId('progress-replace').click();
  byId('progress-replace').click();
  assert.equal(byId('progress-alert').textContent, '');
});
