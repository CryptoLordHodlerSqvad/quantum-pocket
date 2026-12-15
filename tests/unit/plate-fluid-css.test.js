import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const plateCss = await readFile(new URL('css/plate.css', root), 'utf8');

function ruleBody(selector) {
  const start = plateCss.indexOf(`${selector} {`);
  if (start < 0) return '';
  return plateCss.slice(start, plateCss.indexOf('}', start));
}

test('plate.css sets color-scheme dark on the plate scope', () => {
  assert.ok(ruleBody("[data-style='plate']").includes('color-scheme: dark;'));
});

test('the plate chart rule pads the glass and sizes it border-box', () => {
  const body = ruleBody("[data-style='plate'] #chapter-stage .chart:not(.chart-thumb)");
  assert.ok(body.includes('padding: 4px 8px;'));
  assert.ok(body.includes('box-sizing: border-box;'));
});
