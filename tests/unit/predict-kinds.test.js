import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranslator } from '../../src/i18n/t.js';
import { chapterMark, radiationMark } from '../../src/ui/chapter-history.js';
import { screenState } from '../../src/ui/chapter-state.js';
import { celsius } from '../../src/chapters/ch01.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const translatorFor = (lang, dictionaries) =>
  createTranslator({
    dictionaries: { [lang]: dictionaries },
    lang,
    onMissing: (message) => {
      throw new Error(message);
    },
  });

test('chapter kinds give the value prediction to chapter 2 and its mark note', () => {
  assert.ok(read('src/ui/chapter-kinds.js').includes('createPredict: createEnergyPredict, markText: chapterMark'));
});

test('chapter views and history no longer read the shape of the prediction axis', () => {
  assert.ok(!read('src/ui/chapter-views.js').includes('axis.wavelength'));
  assert.ok(!read('src/ui/chapter-history.js').includes('axis.wavelength'));
});

test('chapter state no longer carries the chapter 2 light fields by name', () => {
  assert.ok(!read('src/ui/chapter-state.js').includes('lightFields'));
});

test('chapterMark gives the chapter 2 mark note with the value in Italian', () => {
  const dictionary = JSON.parse(read('i18n/ch02.it.json'));
  const t = translatorFor('it', dictionary);
  const chapter = JSON.parse(read('data/chapters/ch02.json'));
  assert.equal(chapterMark(t, chapter, 0.6, 'it'), t('ch02.predictionMark', { params: { value: '0,60' } }));
});

test('radiationMark gives the chapter 1 mark note with the data temperatures', () => {
  const t = translatorFor('en', JSON.parse(read('i18n/ui.en.json')));
  const chapter = JSON.parse(read('data/chapters/ch01.json'));
  const params = {
    temperature: Math.round(celsius(chapter.prediction.axis.temperature)),
    value: '1.50',
    reference: Math.round(celsius(chapter.experiment.reference)),
  };
  assert.equal(radiationMark(t, chapter, 1.5, 'en'), t('chapter.predictionMark', { params }));
});

test('screenState carries the run extras after verdict, in order', () => {
  const result = screenState({
    chapter: { id: 'ch02' },
    stage: 'nature',
    hypothesis: null,
    prediction: 1.5,
    tried: [],
    total: 5,
    run: { state: () => ({ points: 0, paused: false, measured: [], verdict: null, fired: 7, back: 1 }) },
    explore: { state: () => ({}) },
    bench: { state: () => ({}) },
    aid: { state: () => ({}) },
    notes: { state: () => ({}) },
    idle: { state: () => false },
  });
  assert.equal(result.fired, 7);
  assert.equal(result.back, 1);
  assert.deepEqual(Object.keys(result), [
    'chapter', 'stage', 'hypothesis', 'prediction', 'tried', 'points', 'total', 'paused',
    'measured', 'verdict', 'fired', 'back', 'explore', 'bench', 'aid', 'notebook', 'idle',
    'characters',
  ]);
});
