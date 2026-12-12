import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../../scripts/build.mjs';
import { WEIGHT_CAP, measureWeight } from '../../scripts/weight.mjs';

const SHA = 'abc123def456';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qp-weight-'));
const out = path.join(tmp, 'dist');
const small = path.join(tmp, 'small');
const kb = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

function writeFile(root, rel, content) {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), content);
}

describe('weight', () => {
  test('the built dist stays within the gzip cap and the shares add up', (t) => {
    build({ root: path.resolve('.'), out, sha: SHA });
    const weight = measureWeight(out);
    const { shares } = weight;
    t.diagnostic(`total: raw ${kb(weight.raw)}, gzip ${kb(weight.gzip)}`);
    for (const [name, share] of Object.entries(shares)) {
      t.diagnostic(`${name}: raw ${kb(share.raw)}, gzip ${kb(share.gzip)}`);
    }
    assert.ok(weight.gzip <= WEIGHT_CAP, `gzip ${weight.gzip} above cap ${WEIGHT_CAP}`);
    const sum = (key) => Object.values(shares).reduce((total, share) => total + share[key], 0);
    assert.equal(sum('raw'), weight.raw);
    assert.equal(sum('gzip'), weight.gzip);
    assert.ok(shares.vendor.raw > 0);
    assert.ok(shares.i18n.raw > 0);
  });

  test('each file lands in one share and raw counts its bytes', () => {
    writeFile(small, 'vendor/lib.js', 'export const lib = 1;');
    writeFile(small, 'src/app.js', 'export const app = 2;');
    const { raw, shares } = measureWeight(small);
    assert.equal(raw, Buffer.byteLength('export const lib = 1;') + Buffer.byteLength('export const app = 2;'));
    assert.equal(shares.vendor.raw, Buffer.byteLength('export const lib = 1;'));
    assert.equal(shares.modules.raw, Buffer.byteLength('export const app = 2;'));
    assert.equal(shares.i18n.raw, 0);
    assert.equal(shares.data.raw, 0);
    assert.equal(shares.other.raw, 0);
  });
});
