import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('chapter-screen builds its depth picker through createChapterPicker', async () => {
  const source = await readFile(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.match(source, /import \{ createChapterPicker \} from '\.\/chapter-picker\.js';/);
  assert.ok(!source.includes('createDepthPicker'));
});

test('chapter-picker keeps the depth sample key and dismiss behaviour', async () => {
  const source = await readFile(new URL('../../src/ui/chapter-picker.js', import.meta.url), 'utf8');
  assert.ok(source.includes('depthSample'));
  assert.ok(source.includes('history.back()'));
});
