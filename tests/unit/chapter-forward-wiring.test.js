import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('main.js hands the chapter screen its forward entry and reopens the next chapter', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(source.includes('forward: forwardOf(registry, CHAPTER),'));
  assert.ok(source.includes('onForward: (id) => reopenChapter(id),'));
  assert.ok(source.includes('reopenTarget = chapter;'));
  assert.ok(source.includes("resume: 'chapter', chapter: reopenTarget"));
});

test('main.js stays within the 200 line guard', async () => {
  const source = await readFile(new URL('../../src/main.js', import.meta.url), 'utf8');
  assert.ok(source.split('\n').length <= 200);
});

test('chapter screen wires the end case to the timeline and forwards to history', async () => {
  const source = await readFile(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(source.includes("toTimeline: forward.kind === 'open' ? null : exit"));
  assert.ok(source.includes('markText, forward, onReplay: replay })'));
  assert.ok(source.includes("forward = { kind: 'coming' }"));
});

test('chapter screen stays within the 199 line cap', async () => {
  const source = await readFile(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(source.split('\n').length <= 199);
});
