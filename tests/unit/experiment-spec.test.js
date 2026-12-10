import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { experimentSpec } from '../../src/game/experiment-spec.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const chapter = JSON.parse(fs.readFileSync(`${ROOT}data/chapters/ch01.json`, 'utf8'));

describe('experimentSpec with unknown ids', () => {
  test('an id missing from the chapter is not suitable and does not throw', () => {
    const spec = experimentSpec({ source: 'ghost', detector: 'thermopile' }, chapter);
    assert.equal(spec.suitable, false);
  });

  test('an unknown detector makes a ready bench unsuitable', () => {
    const spec = experimentSpec({ source: 'cavity', detector: 'ghost' }, chapter);
    assert.equal(spec.ready, true);
    assert.equal(spec.suitable, false);
  });
});
