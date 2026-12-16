import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formulaCard } from '../../src/ui/notebook-card.js';

class FakeNode {
  constructor(tag) {
    this.tagName = tag;
    this.className = '';
    this.textContent = '';
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.hidden = false;
  }

  append(...nodes) {
    this.children.push(...nodes);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  addEventListener() {}
}

const fakeDoc = {
  createElement: (tag) => new FakeNode(tag),
  createTextNode: (text) => new FakeNode('#text'),
};

const echo = (key, { params } = {}) => `${key}|${JSON.stringify(params ?? {})}`;

function walk(node, visit) {
  visit(node);
  for (const child of node.children) walk(child, visit);
}

function sourceLines(card) {
  const lines = [];
  walk(card, (node) => {
    if (node.className === 'chapter-source') lines.push(node.textContent);
  });
  return lines;
}

const chapterData = (id) => JSON.parse(readFileSync(new URL(`../../data/chapters/${id}.json`, import.meta.url), 'utf8'));

test('ch09 prints the experiment source once when its source is the same paper', () => {
  const card = formulaCard({ doc: fakeDoc, t: echo, chapter: chapterData('ch09'), depth: 'researcher' });
  const lines = sourceLines(card);

  assert.equal(lines.length, 1);
  assert.match(lines[0], /"pages":"491-494"/);
});

test('ch06 prints the experiment and the source when they are different papers', () => {
  const card = formulaCard({ doc: fakeDoc, t: echo, chapter: chapterData('ch06'), depth: 'researcher' });
  const lines = sourceLines(card);

  assert.equal(lines.length, 2);
  assert.match(lines[0], /"volume":"22","pages":"409-413"/);
  assert.match(lines[1], /"volume":"21","pages":"483-502"/);
});
