import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('main.js hands the progress transfer its chapter, save and replace hooks', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(source.includes('transfer: { chapter: active.chapter'));
  assert.ok(source.includes('|| held) return;'));
  assert.ok(source.split('reopenChapter()').length - 1 >= 2);
  assert.ok(!source.includes('leavingForLang'));
});

test('main.js stays within the 200 line guard', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(source.split('\n').length <= 200);
});

test('depth picker shows the progress section in the settings sheet', async () => {
  const source = await readFile(new URL('../../src/ui/depth-picker.js', import.meta.url), 'utf8');
  assert.ok(source.includes('progressSection({ doc, t, transfer: settings.transfer })'));
});
