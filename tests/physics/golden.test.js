import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const GOLDEN_PATH = fileURLToPath(new URL('./golden.json', import.meta.url));
const MIN_SOURCE_LENGTH = 10;

const golden = JSON.parse(await readFile(GOLDEN_PATH, 'utf8'));
const sections = Object.entries(golden).filter(([name]) => name !== 'review');
const entries = sections.flatMap(([section, items]) =>
  Object.entries(items).map(([name, entry]) => ({ id: `${section}.${name}`, entry })),
);
const toleranced = entries.filter(({ id }) => !id.startsWith('thresholds.'));
const thresholds = entries.filter(({ id }) => id.startsWith('thresholds.'));

function isFiniteNumber(x) {
  return typeof x === 'number' && Number.isFinite(x);
}

describe('golden.json', () => {
  test('golden.json parses and has a review block', () => {
    assert.equal(typeof golden.review.verdict, 'string');
  });

  test('every golden entry has a unit and a non-empty source', () => {
    for (const { id, entry } of entries) {
      assert.ok(typeof entry.unit === 'string' && entry.unit.length > 0, `${id}: unit`);
      assert.equal(typeof entry.source, 'string', `${id}: source`);
      assert.ok(entry.source.length >= MIN_SOURCE_LENGTH, `${id}: source too short`);
    }
  });

  test('every golden value is a finite number', () => {
    for (const { id, entry } of entries) {
      const hasValue = 'value' in entry;
      const hasCases = 'cases' in entry;
      assert.ok(hasValue !== hasCases, `${id}: exactly one of value or cases`);
      if (hasValue) {
        assert.ok(isFiniteNumber(entry.value), `${id}: value`);
        continue;
      }
      assert.ok(Array.isArray(entry.cases) && entry.cases.length > 0, `${id}: cases`);
      entry.cases.forEach((c, i) => {
        for (const [key, field] of Object.entries(c)) {
          assert.ok(isFiniteNumber(field), `${id}: case ${i} field ${key}`);
        }
      });
    }
  });

  test('integer-valued entries are integers', () => {
    const { cases } = golden.hydrogen.radial_nodes;
    for (const { n, l, value } of cases) {
      assert.ok(Number.isInteger(value), `radial_nodes n=${n} l=${l}: not an integer`);
      assert.equal(value, n - l - 1, `radial_nodes n=${n} l=${l}`);
    }
  });

  test('thresholds have a positive value, a unit and a source', () => {
    for (const { id, entry } of thresholds) {
      assert.ok(isFiniteNumber(entry.value) && entry.value > 0, `${id}: value must be a finite number > 0`);
      assert.ok(typeof entry.unit === 'string' && entry.unit.length > 0, `${id}: unit`);
      assert.ok(typeof entry.source === 'string' && entry.source.length >= MIN_SOURCE_LENGTH, `${id}: source`);
      assert.equal('tolerance' in entry, false, `${id}: thresholds carry no tolerance`);
    }
  });

  test('every golden entry declares one tolerance', () => {
    const TOLERANCE_KEYS = ['relative', 'absolute', 'exact'];
    for (const { id, entry } of toleranced) {
      const { tolerance } = entry;
      assert.ok(tolerance && typeof tolerance === 'object' && !Array.isArray(tolerance), `${id}: tolerance`);
      const keys = Object.keys(tolerance);
      assert.equal(keys.length, 1, `${id}: exactly one tolerance key`);
      const [key] = keys;
      assert.ok(TOLERANCE_KEYS.includes(key), `${id}: unknown tolerance key ${key}`);
      if (key === 'exact') {
        assert.equal(tolerance.exact, true, `${id}: exact must be true`);
        const values = 'value' in entry ? [entry.value] : entry.cases.map((c) => c.value);
        for (const v of values) {
          assert.ok(Number.isInteger(v), `${id}: exact value ${v} is not an integer`);
        }
      } else {
        assert.ok(isFiniteNumber(tolerance[key]) && tolerance[key] > 0, `${id}: ${key} must be a finite number > 0`);
      }
      if ('note' in entry) {
        assert.ok(typeof entry.note === 'string' && entry.note.trim().length > 0, `${id}: note`);
      }
    }
  });
});
