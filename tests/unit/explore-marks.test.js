import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markFraction, visibleMarks, nearMark } from '../../src/chapters/marks.js';

const ch01 = JSON.parse(readFileSync(new URL('../../data/chapters/ch01.json', import.meta.url), 'utf8'));
const it = JSON.parse(readFileSync(new URL('../../i18n/ch01.it.json', import.meta.url), 'utf8'));
const en = JSON.parse(readFileSync(new URL('../../i18n/ch01.en.json', import.meta.url), 'utf8'));
const { explore } = ch01;
const { marks } = explore;
const ids = (list) => list.map((mark) => mark.id);

test('markFraction maps temperature to [0, 1] and clamps', () => {
  const range = { min: 1000, max: 6000 };
  assert.equal(markFraction(range, 1000), 0);
  assert.equal(markFraction(range, 6000), 1);
  assert.equal(markFraction(range, 3500), 0.5);
  assert.equal(markFraction(range, 500), 0);
  assert.equal(markFraction(range, 7000), 1);
});

test('visibleMarks: sun is hidden until its challenge is done', () => {
  assert.deepEqual(ids(visibleMarks(marks, new Set())), ['candle', 'bulb']);
  assert.deepEqual(ids(visibleMarks(marks, new Set(['sun']))), ['candle', 'bulb', 'sun']);
});

test('nearMark: nearest visible mark within NEAR_K', () => {
  const none = new Set();
  assert.equal(nearMark(marks, 1900, none).id, 'candle');
  assert.equal(nearMark(marks, 1949, none).id, 'candle');
  assert.equal(nearMark(marks, 1950, none), null);
  assert.equal(nearMark(marks, 2800, none).id, 'bulb');
  assert.equal(nearMark(marks, 5800, none), null);
  assert.equal(nearMark(marks, 5800, new Set(['sun'])).id, 'sun');
  assert.equal(nearMark(marks, 5700, new Set(['sun'])), null);
});

test('data: every mark is complete and within the explore range', () => {
  const grades = ['documented', 'told'];
  for (const mark of marks) {
    assert.ok(mark.id, 'id');
    assert.ok(mark.key, `${mark.id} key`);
    assert.ok(mark.source, `${mark.id} source`);
    assert.ok(mark.note, `${mark.id} note`);
    assert.ok(grades.includes(mark.grade), `${mark.id} grade`);
    assert.equal(typeof mark.temperature, 'number');
    assert.ok(mark.temperature >= explore.min && mark.temperature <= explore.max, `${mark.id} range`);
  }
  assert.equal(new Set(ids(marks)).size, marks.length);
});

test('data: every mark key is translated in both languages', () => {
  for (const mark of marks) {
    assert.ok(mark.key in it, `it: ${mark.key}`);
    assert.ok(mark.key in en, `en: ${mark.key}`);
  }
});

test('data: a challenge-gated mark matches its challenge', () => {
  for (const mark of marks.filter((m) => m.challenge !== undefined)) {
    const challenge = explore.challenges.find((c) => c.id === mark.challenge);
    assert.ok(challenge, `${mark.id} challenge exists`);
    assert.equal(mark.temperature, challenge.temperature);
  }
});

test('data: marks are sorted and at least 600 K apart', () => {
  for (let i = 1; i < marks.length; i += 1) {
    assert.ok(marks[i].temperature - marks[i - 1].temperature >= 600, `${marks[i - 1].id} to ${marks[i].id}`);
  }
});
