import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFileLength } from '../../scripts/guards/file-length.mjs';
import { checkUiStrings } from '../../scripts/guards/ui-strings.mjs';

const lines = (n) => Array.from({ length: n }, (_, i) => `const v${i} = ${i};`).join('\n');

test('201-line js file is one length violation', () => {
  const v = checkFileLength([{ path: 'src/a.js', text: lines(201) }]);
  assert.equal(v.length, 1);
  assert.match(v[0], /201 lines > 200/);
});

test('200-line js file has no length violation', () => {
  assert.deepEqual(checkFileLength([{ path: 'src/a.js', text: lines(200) }]), []);
});

test('trailing newline does not count as a line', () => {
  assert.deepEqual(checkFileLength([{ path: 'src/a.js', text: `${lines(200)}\n` }]), []);
});

test('vendor files are skipped by the length guard', () => {
  const v = checkFileLength([{ path: 'vendor/three-0.187.0/x.js', text: lines(300) }]);
  assert.deepEqual(v, []);
});

test('sw.js is skipped by the length guard', () => {
  assert.deepEqual(checkFileLength([{ path: 'sw.js', text: lines(300) }]), []);
});

test('markdown is not checked by the length guard', () => {
  assert.deepEqual(checkFileLength([{ path: 'README.md', text: lines(201) }]), []);
});

test('player text in a src/ui literal is one violation on its line', () => {
  const v = checkUiStrings([
    { path: 'src/ui/a.js', text: "b.textContent = 'Press the button now';" },
  ]);
  assert.equal(v.length, 1);
  assert.match(v[0], /src\/ui\/a\.js:1:/);
});

test('allowlisted player text has no violation', () => {
  const v = checkUiStrings(
    [{ path: 'src/ui/a.js', text: "b.textContent = 'Press the button now';" }],
    ['Press the button now'],
  );
  assert.deepEqual(v, []);
});

test('keys, selectors, paths and interpolated templates are not player text', () => {
  const v = checkUiStrings([
    {
      path: 'src/ui/a.js',
      text: [
        "const k = 'main-action';",
        "const s = '#app .scene canvas';",
        "const p = './vendor/three.js';",
        'const t = `screen shell ready ${x}`;',
      ].join('\n'),
    },
  ]);
  assert.deepEqual(v, []);
});

test('engine files are not UI paths for the strings guard', () => {
  const v = checkUiStrings([
    { path: 'src/engine/x.js', text: "const m = 'Press the button now';" },
  ]);
  assert.deepEqual(v, []);
});

test('accented Italian text in src/chapters is one violation', () => {
  const v = checkUiStrings([
    { path: 'src/chapters/ch.js', text: 'const s = "Il corpo nero emette";' },
  ]);
  assert.equal(v.length, 1);
});

test('escaped quote inside a src/ui literal is still player text', () => {
  const v = checkUiStrings([
    { path: 'src/ui/a.js', text: "b.textContent = 'Don\\'t press the button';" },
  ]);
  assert.equal(v.length, 1);
});

test('elided Italian word with an apostrophe still counts toward player text', () => {
  const v = checkUiStrings([
    { path: 'src/ui/a.js', text: 'b.textContent = "L\'equazione di Schrödinger";' },
  ]);
  assert.equal(v.length, 1);
});

test('contracted English word with an apostrophe still counts toward player text', () => {
  const v = checkUiStrings([
    { path: 'src/ui/a.js', text: "b.textContent = 'Don\\'t forget it';" },
  ]);
  assert.equal(v.length, 1);
});
