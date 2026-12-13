import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hintOf, unsuitableHint } from '../../src/game/bench-hint.js';

const { instruments } = JSON.parse(readFileSync(new URL('../../data/chapters/ch04.json', import.meta.url), 'utf8'));
const places = ['source', 'sample', 'detector'];
const bench = (source, sample, detector) => ({ source, sample, detector });

test('a wrong lamp on the source gives the lamp hint', () => {
  assert.deepEqual(unsuitableHint(bench('incandescent-lamp', 'grating', 'photographic-plate'), instruments, places), { key: 'ch04.hint.lamp' });
});

test('a wrong lens on the sample gives the lens hint', () => {
  assert.deepEqual(unsuitableHint(bench('hydrogen-tube', 'simple-lens', 'photographic-plate'), instruments, places), { key: 'ch04.hint.lens' });
});

test('the lamp hint comes first when the lamp and the lens are both mounted', () => {
  assert.deepEqual(unsuitableHint(bench('incandescent-lamp', 'simple-lens', 'photographic-plate'), instruments, places), { key: 'ch04.hint.lamp' });
});

test('a right setup or an empty bench gives no unsuitable hint', () => {
  assert.equal(unsuitableHint(bench('hydrogen-tube', 'grating', 'photographic-plate'), instruments, places), null);
  assert.equal(unsuitableHint({}, instruments, places), null);
});

test('an answer replaces the rules hint, and without one the ready hint stays', () => {
  const answer = { key: 'ch04.hint.lamp' };
  assert.deepEqual(hintOf({ ready: true, selected: null, note: null, answer }), answer);
  assert.deepEqual(hintOf({ ready: true, selected: null, note: null, answer: null }), { key: 'bench.hintReady' });
});

test('chapter screen sends Ready through the bench answer before the prediction', async () => {
  const source = readFileSync(new URL('../../src/ui/chapter-screen.js', import.meta.url), 'utf8');
  assert.ok(source.includes("bench.answerUnsuitable() || (prediction === null ? goTo('predict') : enterNature())"));
});

test('the bench clears its answer when the setup changes', () => {
  const source = readFileSync(new URL('../../src/ui/chapter-bench.js', import.meta.url), 'utf8');
  for (const name of ['placeSelected', 'takeOut', 'restore']) {
    const body = source.match(new RegExp(`${name}\\([^)]*\\) \\{.*?\\n\\s*\\}`, 's'))?.[0] ?? '';
    assert.ok(body.includes('answer = null'), `${name} clears answer`);
  }
});
