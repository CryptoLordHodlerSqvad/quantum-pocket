import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { challengesDone } from '../../src/chapters/ch02.js';

const chapter = JSON.parse(
  await readFile(new URL('../../data/chapters/ch02.json', import.meta.url), 'utf8'),
);

test('lithium at 600 THz completes the threshold challenge', () => {
  const done = challengesDone({ chapter, thz: 600, metal: 'lithium', seen: new Set(['lithium']) });
  assert.deepEqual(done, ['threshold']);
});

test('lithium at 740 THz does not complete the threshold challenge', () => {
  const done = challengesDone({ chapter, thz: 740, metal: 'lithium', seen: new Set(['lithium']) });
  assert.deepEqual(done, []);
});

test('sodium at 600 THz does not complete the threshold challenge', () => {
  const done = challengesDone({ chapter, thz: 600, metal: 'sodium', seen: new Set(['sodium']) });
  assert.deepEqual(done, []);
});

test('both metals seen complete the same-slope challenge', () => {
  const seen = new Set(['lithium', 'sodium']);
  const done = challengesDone({ chapter, thz: 740, metal: 'sodium', seen });
  assert.deepEqual(done, ['slope']);
});

test('chapter-kinds registers the photoelectric kind', async () => {
  const source = await readFile(
    new URL('../../src/ui/chapter-kinds.js', import.meta.url),
    'utf8',
  );
  assert.ok(source.includes('photoelectric:'));
});
