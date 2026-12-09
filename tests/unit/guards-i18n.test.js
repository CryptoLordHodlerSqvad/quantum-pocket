import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkI18n } from '../../scripts/guards/i18n.mjs';

const caps = { label: 3, text: 6, explorer: 5, enthusiast: 8, researcher: 12 };
const forbidden = [
  { id: 'x', it: ['la misura disturba'], en: ['measurement disturbs'] },
];
const options = { caps, forbidden };
const shape = (text) => ({ explorer: text, enthusiast: 'x', researcher: 'y' });

function assertOneViolation(dictionaries, key, reason) {
  const violations = checkI18n('ui', dictionaries, options);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.ok(violations[0].includes(key), violations[0]);
  assert.ok(violations[0].includes(reason), violations[0]);
}

test('clean pair has no violations', () => {
  const dictionaries = {
    it: { a: 'Ciao', b: { explorer: 'Nel {year} *n*', enthusiast: 'x', researcher: 'y' } },
    en: { a: 'Hi', b: { explorer: 'In {year} *n*', enthusiast: 'x', researcher: 'y' } },
  };
  assert.deepEqual(checkI18n('ui', dictionaries, options), []);
});

test('a four-digit year outside placeholders passes', () => {
  const dictionaries = { it: { a: 'Nel 1900' }, en: { a: 'In 1900' } };
  assert.deepEqual(checkI18n('ui', dictionaries, options), []);
});

test('a key missing in one language is reported', () => {
  const dictionaries = { it: { a: 'Ciao' }, en: {} };
  assertOneViolation(dictionaries, 'a', 'missing key');
});

test('a missing depth is reported', () => {
  const dictionaries = {
    it: { b: { explorer: 'x', enthusiast: 'x' } },
    en: { b: shape('x') },
  };
  assertOneViolation(dictionaries, 'b', 'missing depth researcher');
});

test('an unknown depth is reported', () => {
  const dictionaries = {
    it: { b: { ...shape('x'), expert: 'x' } },
    en: { b: shape('x') },
  };
  assertOneViolation(dictionaries, 'b', 'unknown depth expert');
});

test('a string in one language and an object in another is reported', () => {
  const dictionaries = { it: { a: 'Ciao' }, en: { a: shape('Hi') } };
  assertOneViolation(dictionaries, 'a', 'shape differs');
});

test('differing placeholders are reported', () => {
  const dictionaries = { it: { a: 'Nel {year}' }, en: { a: 'In {when}' } };
  assertOneViolation(dictionaries, 'a', 'placeholders differ');
});

test('a label above its word cap is reported', () => {
  const dictionaries = { it: { 'action.a': 'uno due tre quattro' }, en: { 'action.a': 'one two' } };
  assertOneViolation(dictionaries, 'action.a', '4 words > 3');
});

test('a plain string of four words passes the text cap', () => {
  const dictionaries = { it: { 'hint.x': 'uno due tre quattro' }, en: { 'hint.x': 'one two' } };
  assert.deepEqual(checkI18n('ui', dictionaries, options), []);
});

test('a plain string above the text cap is reported', () => {
  const dictionaries = { it: { 'hint.x': 'uno due tre quattro cinque sei sette' }, en: { 'hint.x': 'one two' } };
  assertOneViolation(dictionaries, 'hint.x', '7 words > 6');
});

test('a depth text above its word cap is reported', () => {
  const dictionaries = {
    it: { b: { ...shape('x'), explorer: 'uno due tre quattro cinque sei' } },
    en: { b: shape('x') },
  };
  assertOneViolation(dictionaries, 'b:explorer', '6 words > 5');
});

test('a forbidden phrase is reported case-insensitively', () => {
  const dictionaries = { it: { a: 'La Misura DISTURBA' }, en: { a: 'ok' } };
  assertOneViolation(dictionaries, 'a', 'forbidden phrase "la misura disturba" (x)');
});

test('a digit outside a placeholder is reported', () => {
  const dictionaries = { it: { a: 'Ne arrivano 4' }, en: { a: 'Four arrive' } };
  assertOneViolation(dictionaries, 'a', 'number outside placeholder');
});

test('an odd number of asterisks is reported', () => {
  const dictionaries = { it: { a: 'un *due' }, en: { a: 'one two' } };
  assertOneViolation(dictionaries, 'a', 'unbalanced mark');
});

test('markup other than *term* is reported', () => {
  const dictionaries = { it: { a: 'uno_due' }, en: { a: 'one two' } };
  assertOneViolation(dictionaries, 'a', 'markup other than *term*');
});

for (const value of [3, null, [], true]) {
  test(`a value of type ${JSON.stringify(value)} is reported as invalid value type`, () => {
    const dictionaries = { it: { a: value }, en: { a: 'Hi' } };
    assertOneViolation(dictionaries, 'a', 'invalid value type');
  });
}

test('a non-string depth value is reported as invalid value type', () => {
  const dictionaries = {
    it: { b: { explorer: 42, enthusiast: 'x', researcher: 'y' } },
    en: { b: shape('x') },
  };
  assertOneViolation(dictionaries, 'explorer', 'invalid value type');
});

for (const text of ['{count lines', 'count} lines', '{count!} lines']) {
  test(`the malformed placeholder in "${text}" is reported`, () => {
    const dictionaries = { it: { a: text }, en: { a: 'one line' } };
    assertOneViolation(dictionaries, 'a', 'malformed placeholder');
  });
}

test('a well-formed placeholder is not reported as malformed', () => {
  const dictionaries = { it: { a: '{count} lines' }, en: { a: '{count} lines' } };
  assert.deepEqual(checkI18n('ui', dictionaries, options), []);
});

const phraseOptions = {
  caps,
  forbidden: [{ id: 'x', it: ['trasmette informazione'], en: ['transmits information'] }],
};

test('marks and double spaces are normalised before matching', () => {
  const dictionaries = { it: { a: 'Il segnale *trasmette*  informazione' }, en: { a: 'ok' } };
  const violations = checkI18n('ui', dictionaries, phraseOptions);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.ok(violations[0].includes('forbidden phrase "trasmette informazione" (x)'));
});

test('a forbidden phrase in title case is reported', () => {
  const dictionaries = { it: { a: 'Trasmette Informazione' }, en: { a: 'ok' } };
  const violations = checkI18n('ui', dictionaries, phraseOptions);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.ok(violations[0].includes('forbidden phrase "trasmette informazione" (x)'));
});

test('a typographic apostrophe in the text matches the phrase', () => {
  const dictionaries = { it: { a: 'L’osservazione disturba' }, en: { a: 'ok' } };
  const forbiddenApostrophe = { caps, forbidden: [{ id: 'x', it: ["l'osservazione disturba"], en: [] }] };
  assert.equal(checkI18n('ui', dictionaries, forbiddenApostrophe).length, 1);
});

test('an exemption for the key and concept waives the phrase', () => {
  const dictionaries = { it: { a: 'Non trasmette informazione' }, en: { a: 'ok' } };
  const exemptions = [{ key: 'a', concept: 'x', reason: 'negation' }];
  assert.deepEqual(checkI18n('ui', dictionaries, { ...phraseOptions, exemptions }), []);
});

test('an exemption with an empty reason is itself a violation', () => {
  const dictionaries = { it: { a: 'Ciao' }, en: { a: 'Hi' } };
  const exemptions = [{ key: 'a', concept: 'x', reason: '  ' }];
  const violations = checkI18n('ui', dictionaries, { ...phraseOptions, exemptions });
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.ok(violations[0].includes('data/forbidden-exemptions.json: a: invalid exemption'));
});

test('a plural form without its pair is reported in each language', () => {
  const dictionaries = {
    it: { 'lines.one': '{count} riga' },
    en: { 'lines.one': '{count} line' },
  };
  const violations = checkI18n('ui', dictionaries, options);
  assert.equal(violations.length, 2, violations.join('\n'));
  assert.ok(violations.every((v) => v.includes('missing plural pair lines.other')));
});

test('a complete plural pair in both languages has no violations', () => {
  const dictionaries = {
    it: { 'lines.one': '{count} riga', 'lines.other': '{count} righe' },
    en: { 'lines.one': '{count} line', 'lines.other': '{count} lines' },
  };
  assert.deepEqual(checkI18n('ui', dictionaries, options), []);
});

test('an exemption naming an unknown concept is itself a violation', () => {
  const dictionaries = { it: { a: 'Ciao' }, en: { a: 'Hi' } };
  const exemptions = [{ key: 'a', concept: 'y', reason: 'negation' }];
  const violations = checkI18n('ui', dictionaries, { ...phraseOptions, exemptions });
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.ok(violations[0].includes('data/forbidden-exemptions.json: a: invalid exemption'));
});

test("U+2018 and U+02BC apostrophes match the phrase l'osservazione", () => {
  for (const text of ['L‘osservazione disturba', 'Lʼosservazione disturba']) assert.equal(checkI18n('ui', { it: { a: text }, en: { a: 'ok' } }, { caps, forbidden: [{ id: 'x', it: ["l'osservazione disturba"], en: [] }] }).length, 1);
});
