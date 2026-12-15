import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanProgress, isSnapshot } from '../../src/state/progress.js';

const snapshot = {
  stage: 'bench',
  hypothesis: 'wien',
  tried: ['wien'],
  temperature: null,
  challenges: [],
  bench: { source: 'cavity' },
  extra: 1,
};

test('cleanProgress keeps only the known fields', () => {
  const parsed = {
    version: 1,
    chapter: 'ch01',
    snapshot,
    notebook: { found: ['beckmann'], seen: [], other: 2 },
    admin: true,
  };
  assert.deepEqual(cleanProgress(parsed), {
    version: 1,
    chapter: 'ch01',
    snapshot: {
      stage: 'bench',
      hypothesis: 'wien',
      tried: ['wien'],
      temperature: null,
      challenges: [],
      bench: { source: 'cavity' },
    },
    notebook: { found: ['beckmann'], seen: [] },
  });
});

test('cleanProgress copies the bench and the arrays', () => {
  const parsed = {
    version: 1,
    chapter: 'ch01',
    snapshot,
    notebook: { found: ['beckmann'], seen: [] },
  };
  const cleaned = cleanProgress(parsed);
  assert.notEqual(cleaned.snapshot.bench, parsed.snapshot.bench);
  assert.notEqual(cleaned.snapshot.tried, parsed.snapshot.tried);
  assert.notEqual(cleaned.snapshot.challenges, parsed.snapshot.challenges);
  assert.notEqual(cleaned.notebook.found, parsed.notebook.found);
});

test('isSnapshot accepts a valid snapshot and rejects the rest', () => {
  assert.equal(isSnapshot(snapshot), true);
  assert.equal(isSnapshot(null), false);
  assert.equal(isSnapshot([]), false);
  assert.equal(
    isSnapshot({ stage: 'nowhere', hypothesis: null, tried: [], temperature: null, challenges: [] }),
    false,
  );
});
