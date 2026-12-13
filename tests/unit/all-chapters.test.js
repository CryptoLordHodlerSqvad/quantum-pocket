import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateChapter } from '../../src/chapters/schema.js';
import { kindOf } from '../../src/chapters/kinds.js';
import { readRegistry } from '../../src/chapters/registry.js';
import { SUPPORTED } from '../../src/i18n/lang.js';
import { DEPTHS, PLACEHOLDER } from '../../src/i18n/t.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const readJson = (rel) => JSON.parse(fs.readFileSync(`${ROOT}${rel}`, 'utf8'));
const isText = (value) => typeof value === 'string' && value.trim() !== '';
const SOURCED = ['title', 'intro', 'problem', 'instruments', 'hypotheses', 'anecdotes', 'history'];
const UI_ACTIONS = ['action.chapter', 'action.resume'];

const registry = readRegistry(readJson('data/chapters/index.json'));

function walk(node, visit) {
  if (Array.isArray(node)) {
    node.forEach((child) => walk(child, visit));
  } else if (node !== null && typeof node === 'object') {
    visit(node);
    Object.values(node).forEach((child) => walk(child, visit));
  }
}

function keyStrings(chapter) {
  const found = [];
  walk(chapter, (node) => {
    for (const name of ['key', 'prompt']) {
      if (typeof node[name] === 'string') found.push(node[name]);
    }
  });
  return found;
}

function sourcedItems(id, chapter) {
  const items = [];
  for (const section of SOURCED) {
    walk(chapter[section], (node) => {
      if (typeof node.key === 'string' && node.key.startsWith(`${id}.`)) items.push(node);
    });
  }
  return items;
}

function placeholders(text) {
  return [...String(text).matchAll(PLACEHOLDER)].map((match) => match[1]).sort();
}

function placeholderMap(value) {
  if (typeof value !== 'object' || value === null) return placeholders(value);
  return Object.fromEntries(Object.entries(value).map(([depth, text]) => [depth, placeholders(text)]));
}

function assertSources(id, chapter) {
  for (const item of sourcedItems(id, chapter)) {
    assert.ok(isText(item.source), `${item.key}: source`);
    assert.equal(typeof item.grade, 'string', `${item.key}: grade`);
  }
  assert.ok(isText(chapter.experiment.source), 'experiment.source');
}

function assertInstruments(chapter) {
  const slots = new Set(chapter.instruments.map((instrument) => instrument.slot));
  for (const slot of slots) {
    assert.ok(
      chapter.instruments.some((instrument) => instrument.slot === slot && instrument.right === true),
      `slot ${slot} has no right instrument`,
    );
  }
}

function assertChoices(chapter) {
  const hypothesisIds = chapter.hypotheses.map((hypothesis) => hypothesis.id);
  const choices = chapter.prediction.choices;
  for (const choice of choices) {
    assert.ok(
      choice.hypothesis === null || hypothesisIds.includes(choice.hypothesis),
      `choice ${choice.id}: unknown hypothesis`,
    );
  }
  assert.equal(choices.filter((choice) => choice.hypothesis === null).length, 1, 'one null choice');
}

function assertTexts(id, chapter, dictionaries) {
  const keys = new Set(keyStrings(chapter));
  for (const lang of SUPPORTED) {
    for (const key of keys) {
      assert.ok(Object.hasOwn(dictionaries[lang], key), `${lang}: missing ${key}`);
    }
  }
  const { it, en } = dictionaries;
  const allKeys = [...new Set([...Object.keys(it), ...Object.keys(en)])].sort();
  assert.deepEqual(Object.keys(it).sort(), Object.keys(en).sort(), `${id}: it and en keys differ`);
  for (const key of allKeys) {
    for (const lang of SUPPORTED) {
      const value = dictionaries[lang][key];
      if (typeof value === 'object' && value !== null) {
        assert.deepEqual(Object.keys(value).sort(), [...DEPTHS].sort(), `${lang}: ${key} depths`);
      }
    }
    assert.deepEqual(placeholderMap(it[key]), placeholderMap(en[key]), `${key}: placeholders differ`);
  }
}

describe('all chapters', () => {
  for (const { id } of registry) {
    test(id, () => {
      const chapter = readJson(`data/chapters/${id}.json`);
      const dictionaries = Object.fromEntries(
        SUPPORTED.map((lang) => [lang, readJson(`i18n/${id}.${lang}.json`)]),
      );
      assert.equal(chapter.id, id);
      assert.deepEqual(validateChapter(chapter, dictionaries), []);
      assert.doesNotThrow(() => kindOf(chapter));
      assertSources(id, chapter);
      assertInstruments(chapter);
      assertChoices(chapter);
      assertTexts(id, chapter, dictionaries);
    });
  }

  test('the ui dictionaries name the chapter and resume actions in every language', () => {
    for (const lang of SUPPORTED) {
      const ui = readJson(`i18n/ui.${lang}.json`);
      for (const key of UI_ACTIONS) assert.ok(isText(ui[key]), `${lang}: ${key}`);
    }
  });

  test('the registry lists eleven playable chapters in order', () => {
    const ids = Array.from({ length: 11 }, (_, index) => `ch${String(index + 1).padStart(2, '0')}`);
    assert.equal(registry.length, 11);
    assert.ok(registry.every((entry) => !entry.coming));
    assert.deepEqual(registry.map((entry) => entry.id), ids);
  });
});
