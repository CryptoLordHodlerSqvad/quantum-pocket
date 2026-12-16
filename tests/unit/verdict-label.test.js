import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verdictLabel } from '../../src/ui/stamp.js';

const root = new URL('../../', import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), 'utf8');

function fakeDocument() {
  return {
    createElement: (tag) => ({ tag, id: '', className: '', textContent: '' }),
  };
}

test('verdictLabel is a paragraph with the translated hypothesis line', () => {
  const calls = [];
  const t = (key, options) => {
    calls.push({ key, options });
    return 'Hypothesis by Max Planck, 1900';
  };
  const label = verdictLabel(fakeDocument(), t, { person: 'Max Planck', year: 1900 });
  assert.equal(label.tag, 'p');
  assert.equal(label.className, 'chapter-verdict-of');
  assert.equal(label.textContent, 'Hypothesis by Max Planck, 1900');
  assert.deepEqual(calls, [
    { key: 'chapter.verdictOf', options: { params: { person: 'Max Planck', year: '1900' } } },
  ]);
});

const VERDICT_SOURCES = [
  'src/ui/chapter-result.js',
  'src/ui/ch02-nature.js',
  'src/ui/ch03-nature.js',
  'src/ui/ch04-nature.js',
  'src/ui/ch05-nature.js',
  'src/ui/ch06-nature.js',
  'src/ui/ch07-nature.js',
  'src/ui/ch08-nature.js',
  'src/ui/ch09-nature.js',
  'src/ui/ch10-nature.js',
  'src/ui/ch11-nature.js',
];

const LABEL_BEFORE_STAMP = /verdictLabel\(doc, t, chosen\),\s*(stamp,|\.\.\.(verdictParts|parts)\b)/;

test('every verdict view puts the label directly before its stamp', () => {
  for (const file of VERDICT_SOURCES) {
    assert.match(read(file), LABEL_BEFORE_STAMP, `${file} must place the label directly before the stamp`);
  }
});

test('verdict.css styles the label and sets the prediction line apart', () => {
  const css = read('css/verdict.css');
  assert.ok(css.includes('#chapter .chapter-verdict-of'));
  assert.ok(css.includes('margin: 16px 0 0;'));
  assert.ok(css.includes('#chapter #chapter-outcome'));
  assert.ok(css.includes('border-left: 3px dashed var(--text-2);'));
});

test('index.html links verdict.css right after interferometer.css and before end.css', () => {
  const html = read('index.html');
  const interferometer = html.indexOf('./css/interferometer.css');
  assert.ok(interferometer >= 0);
  assert.ok(html.slice(interferometer).split('\n')[1].includes('./css/verdict.css'));
  assert.ok(html.slice(html.indexOf('./css/verdict.css')).split('\n')[1].includes('./css/end.css'));
});
