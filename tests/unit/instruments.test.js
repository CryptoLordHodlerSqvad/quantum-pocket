import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { metInstrument } from '../../src/chapters/instruments.js';
import { validateChapter } from '../../src/chapters/schema.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));

const ch05 = () => readJson('data/chapters/ch05.json');
const dictionaries = () => ({
  it: readJson('i18n/ch05.it.json'),
  en: readJson('i18n/ch05.en.json'),
});

describe('metInstrument', () => {
  test('no snapshot means no instrument', () => {
    assert.equal(metInstrument({ meets: 'qubit' }, null), null);
  });

  test('an unfinished chapter gives no instrument', () => {
    assert.equal(metInstrument({ meets: 'qubit' }, { stage: 'read', finished: false }), null);
  });

  test('a finished chapter gives its instrument', () => {
    assert.equal(metInstrument({ meets: 'qubit' }, { stage: 'explore', finished: true }), 'qubit');
  });

  test('old progress finished by stage keeps the instrument', () => {
    assert.equal(metInstrument({ meets: 'lab' }, { stage: 'history' }), 'lab');
  });

  test('a finished chapter played again stays met', () => {
    assert.equal(metInstrument({ meets: 'lab' }, { stage: 'read', finished: true }), 'lab');
  });

  test('a chapter without meets gives no instrument', () => {
    assert.equal(metInstrument({}, { stage: 'explore', finished: true }), null);
  });
});

describe('meets in chapter data', () => {
  test('ch05 meets the qubit, ch08 the lab', () => {
    assert.equal(ch05().meets, 'qubit');
    assert.equal(readJson('data/chapters/ch08.json').meets, 'lab');
  });

  test('ch05 ends on a today step', () => {
    const steps = ch05().steps;
    assert.equal(steps[steps.length - 1].today, true);
  });

  test('no other chapter file declares meets', () => {
    const files = fs.readdirSync(`${ROOT}data/chapters`).filter((name) => /^ch\d{2}\.json$/.test(name));
    const declaring = files.filter((name) => readJson(`data/chapters/${name}`).meets !== undefined);
    assert.deepEqual(declaring.sort(), ['ch05.json', 'ch08.json']);
  });

  test('ch05 as is gives no meets problem', () => {
    const problems = validateChapter(ch05(), dictionaries());
    assert.equal(problems.some((problem) => problem.includes('meets')), false);
  });

  test('an unknown instrument in meets is reported', () => {
    const data = ch05();
    data.meets = 'nope';
    const problems = validateChapter(data, dictionaries());
    assert.equal(problems.some((problem) => problem.includes('meets')), true);
  });
});
