import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stamp } from '../../src/ui/stamp.js';

const fakeDoc = {
  createElement: (tag) => ({ tagName: tag, className: '', id: '', textContent: '', dataset: {} }),
};
const t = (key) => `[${key}]`;

test('stamp(holds) is a p with the holds class and the holds text', () => {
  const node = stamp(fakeDoc, t, true);
  assert.equal(node.tagName, 'p');
  assert.equal(node.className, 'chapter-stamp holds');
  assert.equal(node.textContent, '[chapter.holds]');
});

test('stamp(not holds) is a p with the base class and the not-holds text', () => {
  const node = stamp(fakeDoc, t, false);
  assert.equal(node.tagName, 'p');
  assert.equal(node.className, 'chapter-stamp');
  assert.equal(node.textContent, '[chapter.notHolds]');
});

test('only stamp.js builds the chapter-stamp class', () => {
  const uiDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'ui');
  const files = readdirSync(uiDir).filter((name) => name.endsWith('.js'));
  const owners = files.filter((name) => readFileSync(join(uiDir, name), 'utf8').includes("'chapter-stamp"));
  assert.deepEqual(owners, ['stamp.js']);
});
