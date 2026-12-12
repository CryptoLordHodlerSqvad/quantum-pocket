import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  railSlots, place, removeInstrument, slotOf, isReady, restoreBench,
} from '../../src/game/bench.js';
import { experimentSpec } from '../../src/game/experiment-spec.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const chapter = JSON.parse(fs.readFileSync(`${ROOT}data/chapters/ch01.json`, 'utf8'));
const { instruments } = chapter;
const cavity = instruments[0];
const thermopile = instruments[1];
const lamp = { id: 'lamp', slot: 'source', right: false };

describe('bench', () => {
  test('railSlots of ch01 are source and detector', () => {
    assert.deepEqual(railSlots(instruments), ['source', 'detector']);
  });

  test('placing on a wrong slot returns the same bench', () => {
    const bench = {};
    assert.equal(place(bench, cavity, 'detector'), bench);
  });

  test('placing on the right slot returns a new bench and leaves the input unchanged', () => {
    const bench = {};
    assert.deepEqual(place(bench, cavity, 'source'), { source: 'cavity' });
    assert.deepEqual(bench, {});
  });

  test('a new instrument replaces the previous occupant of its slot', () => {
    const bench = place({}, cavity, 'source');
    assert.deepEqual(place(bench, lamp, 'source'), { source: 'lamp' });
  });

  test('removeInstrument drops the id from the bench', () => {
    assert.deepEqual(removeInstrument({ source: 'cavity', detector: 'thermopile' }, 'cavity'), { detector: 'thermopile' });
  });

  test('slotOf finds the slot of an id or returns null', () => {
    const bench = { source: 'cavity' };
    assert.equal(slotOf(bench, 'cavity'), 'source');
    assert.equal(slotOf(bench, 'thermopile'), null);
  });

  test('isReady needs both source and detector', () => {
    assert.equal(isReady({}), false);
    assert.equal(isReady({ source: 'cavity' }), false);
    assert.equal(isReady({ source: 'cavity', detector: 'thermopile' }), true);
  });

  test('isReady needs every place of the chapter', () => {
    assert.equal(isReady({ source: 'a', detector: 'b' }, ['source', 'sample', 'detector']), false);
    assert.equal(isReady({ source: 'a', sample: 'c', detector: 'b' }, ['source', 'sample', 'detector']), true);
  });

  test('restoreBench turns unknown input into a valid bench', () => {
    for (const value of [null, 'x', []]) assert.deepEqual(restoreBench(value, instruments), {});
    assert.deepEqual(
      restoreBench({ source: 'cavity', detector: 'thermopile' }, instruments),
      { source: 'cavity', detector: 'thermopile' },
    );
    assert.deepEqual(
      restoreBench({ roof: 'cavity', source: 'ghost', detector: 'cavity' }, instruments),
      {},
    );
  });

  test('a saved bench restores identically after JSON', () => {
    const bench = { source: 'cavity', detector: 'thermopile' };
    assert.deepEqual(restoreBench(JSON.parse(JSON.stringify(bench)), instruments), bench);
  });

  test('experimentSpec of an empty bench is not ready', () => {
    assert.deepEqual(experimentSpec({}, chapter), {
      ready: false, suitable: false, instruments: [], experiment: null,
    });
  });

  test('experimentSpec of cavity and thermopile is ready and suitable', () => {
    const spec = experimentSpec({ source: 'cavity', detector: 'thermopile' }, chapter);
    assert.equal(spec.ready, true);
    assert.equal(spec.suitable, true);
    assert.deepEqual(spec.instruments, ['cavity', 'thermopile']);
    assert.equal(spec.experiment, chapter.experiment);
  });

  test('experimentSpec of lamp and thermopile is ready but not suitable', () => {
    const chapterWithLamp = { ...chapter, instruments: [lamp, thermopile] };
    const spec = experimentSpec({ source: 'lamp', detector: 'thermopile' }, chapterWithLamp);
    assert.equal(spec.ready, true);
    assert.equal(spec.suitable, false);
  });
});
