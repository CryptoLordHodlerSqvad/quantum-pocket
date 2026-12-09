import { execFile } from 'node:child_process';
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../../scripts/build.mjs';
import { createServer } from '../../scripts/serve.mjs';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCRIPT = path.join(REPO_ROOT, 'scripts/smoke-deployed.sh');
const SHA = 'abc123def456';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qp-smoke-'));
const out = path.join(tmp, 'dist');
const indexPath = path.join(out, 'index.html');
const server = createServer(out);
let base;

function runSmoke(args) {
  return new Promise((resolve) => {
    execFile('bash', [SCRIPT, ...args], { timeout: 60000 }, (error, stdout, stderr) => {
      resolve({ code: error ? error.code : 0, stdout, stderr });
    });
  });
}

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/quantum-pocket/`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe('smoke-deployed.sh', () => {
  test('passes on a served build and prints its sha', async () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    const res = await runSmoke([base]);
    assert.equal(res.code, 0, res.stderr);
    assert.match(res.stdout, /smoke ok abc123def456/);
  });

  test('fails when a referenced file is missing', async () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    fs.rmSync(path.join(out, 'v', SHA, 'src/main.js'));
    const res = await runSmoke([base]);
    assert.equal(res.code, 1);
  });

  test('fails when the page mixes two builds', async () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    const html = fs.readFileSync(indexPath, 'utf8');
    fs.writeFileSync(indexPath, html.replace('./v/abc123def456/css/', './v/fff000fff000/css/'));
    const res = await runSmoke([base]);
    assert.equal(res.code, 1);
    assert.match(res.stderr, /mixes/);
  });

  test('fails when sw.js is not served', async () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    fs.rmSync(path.join(out, 'sw.js'));
    const res = await runSmoke([base]);
    assert.equal(res.code, 1);
    assert.match(res.stderr, /sw\.js/);
  });

  test('fails when sw.js carries another build sha', async () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    const swPath = path.join(out, 'sw.js');
    fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace(SHA, 'fff000fff000'));
    const res = await runSmoke([base]);
    assert.equal(res.code, 1);
    assert.match(res.stderr, /sw\.js is not build/);
  });

  test('exits 2 with usage when no base url is given', async () => {
    const res = await runSmoke([]);
    assert.equal(res.code, 2);
    assert.match(res.stderr, /usage/);
  });
});
