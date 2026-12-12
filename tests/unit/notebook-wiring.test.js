import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('chapter screen wires the notebook view to the notebook engine', async () => {
  const source = await read('../../src/ui/chapter-screen.js');
  assert.match(source, /from '\.\/notebook\.js'/);
  assert.match(source, /from '\.\.\/game\/notebook\.js'/);
  assert.match(source, /notes\.sync\(/);
});

test('main passes the saved notebook to the chapter screen', async () => {
  const source = await read('../../src/main.js');
  assert.match(source, /notebook: .*notebookOf\(progress, CHAPTER\)/);
});

test('the chapter history no longer lists the anecdotes', async () => {
  const source = await read('../../src/ui/chapter-history.js');
  assert.doesNotMatch(source, /chapter\.anecdotes/);
});

test('the anecdotes heading key is gone from both languages', async () => {
  for (const file of ['../../i18n/ui.it.json', '../../i18n/ui.en.json']) {
    const dictionary = JSON.parse(await read(file));
    assert.equal('chapter.anecdotes' in dictionary, false, file);
  }
});
