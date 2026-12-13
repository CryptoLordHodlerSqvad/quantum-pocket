import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../css/spectrum.css', import.meta.url), 'utf8');

test('the spectrum css has no furnace disc rule for the explore colour', () => {
  assert.equal(css.includes('#explore-colour'), false);
});

test('the spectrum css styles the readout row', () => {
  assert.ok(css.includes('.ch04-readout {'));
  assert.ok(css.includes('.ch04-readout p { margin: 0; }'));
});

test('the spectrum css sizes the level upper slider and the steppers to 48 px', () => {
  assert.ok(css.includes('#explore-upper { flex: 1; width: 100%; min-height: 48px; }'));
  assert.ok(css.includes('#explore-lower, #explore-higher { min-width: 48px; min-height: 48px;'));
});
