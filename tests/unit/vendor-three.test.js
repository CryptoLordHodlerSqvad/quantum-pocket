import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../../', import.meta.url);
const vendorDir = new URL('vendor/three-0.187.0/', root);
const sums = await readFile(new URL('SHA256SUMS', vendorDir), 'utf8');
const entries = sums
  .split('\n')
  .filter((line) => line.trim() !== '')
  .map((line) => {
    const match = line.match(/^([0-9a-f]{64})  (\S+)$/);
    assert.ok(match, `malformed SHA256SUMS line: ${line}`);
    return { hex: match[1], file: match[2] };
  });

test('SHA256SUMS lists three.module.js and three.core.js', () => {
  const files = entries.map((entry) => entry.file);
  assert.ok(files.includes('three.module.js'));
  assert.ok(files.includes('three.core.js'));
});

for (const { hex, file } of entries) {
  test(`vendored ${file} matches its sha256`, async () => {
    const bytes = await readFile(new URL(file, vendorDir));
    const actual = createHash('sha256').update(bytes).digest('hex');
    assert.equal(actual, hex);
  });
}
