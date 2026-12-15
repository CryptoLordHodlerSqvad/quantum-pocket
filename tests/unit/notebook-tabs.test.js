import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('notebook tabs expose a WAI-ARIA tablist with keyboard support', async () => {
  const source = await read('../../src/ui/notebook-tabs.js');
  for (const role of ['tablist', 'tab', 'tabpanel']) assert.match(source, new RegExp(`'${role}'`));
  for (const attribute of ['aria-selected', 'aria-controls', 'aria-labelledby']) {
    assert.match(source, new RegExp(attribute));
  }
  for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) assert.match(source, new RegExp(key));
  assert.match(source, /t\('notebook\.people'\)/);
});

test('notebook panel wears the notes style and groups pages by person', async () => {
  const source = await read('../../src/ui/notebook.js');
  assert.match(source, /setStyle\(panel, 'notes'\)/);
  assert.match(source, /byPerson/);
});

test('notebook formula slot is hidden from assistive technology', async () => {
  const source = await read('../../src/ui/notebook-pages.js');
  assert.match(source, /notebook-formula/);
  assert.match(source, /aria-hidden/);
});
