import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const benchModels = await readFile(new URL('src/render/bench-models.js', root), 'utf8');
const chapterCss = await readFile(new URL('css/chapter.css', root), 'utf8');

test('the detector case is lighter so it stands out from the dark background', () => {
  assert.ok(benchModels.includes('case: 0x7a8696,'));
});

test('hypothesis cards draw their curve at full width', () => {
  const rules = [...chapterCss.matchAll(/([^{}]+)\{([^}]*)\}/g)];
  const rule = rules.find(([, selectors]) =>
    selectors.split(',').map((s) => s.trim()).includes('.chapter-card .chart-thumb'),
  );
  assert.ok(rule, '.chapter-card .chart-thumb rule not found');
  assert.ok(rule[2].includes('max-width: none'));
  assert.ok(rule[2].includes('width: 100%'));
});
