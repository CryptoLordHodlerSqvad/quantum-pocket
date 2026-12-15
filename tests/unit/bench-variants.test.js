import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelVisibility } from '../../src/render/bench-layout.js';

const VARIANTS = ['incandescent-lamp', 'simple-lens'];
const PLACES = ['source', 'sample', 'detector'];

test('modelVisibility hides the target of a place holding a variant', () => {
  assert.deepEqual(
    modelVisibility({ source: 'incandescent-lamp', sample: 'grating' }, PLACES, VARIANTS),
    {
      targets: { source: false, sample: true, detector: true },
      variants: { 'incandescent-lamp': true, 'simple-lens': false },
    },
  );
});

test('modelVisibility shows every target and hides every variant when nothing is mounted', () => {
  assert.deepEqual(modelVisibility({}, PLACES, VARIANTS), {
    targets: { source: true, sample: true, detector: true },
    variants: { 'incandescent-lamp': false, 'simple-lens': false },
  });
});

test('modelVisibility with no variants keeps every target shown', () => {
  assert.deepEqual(modelVisibility({ source: 'cavity' }, PLACES, []), {
    targets: { source: true, sample: true, detector: true },
    variants: {},
  });
});

test('bench-scene reads variants from the models and applies modelVisibility', () => {
  const source = readFileSync(new URL('../../src/render/bench-scene.js', import.meta.url), 'utf8');
  assert.match(source, /import \{[^}]*\bmodelVisibility\b[^}]*\} from '\.\/bench-layout\.js'/);
  assert.match(source, /const \{ parts, targets, variants = \{\} \} = models\(/);
});
