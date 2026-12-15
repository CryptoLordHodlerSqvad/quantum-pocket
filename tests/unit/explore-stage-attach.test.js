import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const stageJs = await readFile(new URL('src/ui/explore-stage.js', root), 'utf8');

function occurrences(text, needle) {
  return text.split(needle).length - 1;
}

test('the explore stage reads its background once the caller has attached the element', () => {
  assert.equal(occurrences(stageJs, 'queueMicrotask(syncBackground)'), 1);
});

test('the explore stage uses syncBackground for the colour-scheme listener', () => {
  assert.ok(!stageJs.includes('onColourSchemeChange'));
  assert.ok(stageJs.includes("addEventListener('change', syncBackground)"));
  assert.ok(stageJs.includes("removeEventListener('change', syncBackground)"));
});
