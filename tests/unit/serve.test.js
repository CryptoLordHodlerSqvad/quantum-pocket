import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../../scripts/serve.mjs';

const server = createServer();
let base;

before(async () => {
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('serves files under the /quantum-pocket/ prefix with their content type', async () => {
  const res = await fetch(`${base}/quantum-pocket/package.json`);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/json');
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('rejects paths without the /quantum-pocket/ prefix', async () => {
  const res = await fetch(`${base}/package.json`);
  assert.equal(res.status, 404);
});

test('returns 404 for a missing file', async () => {
  const res = await fetch(`${base}/quantum-pocket/nope.js`);
  assert.equal(res.status, 404);
});

test('never serves a file outside the root', async () => {
  const res = await fetch(`${base}/quantum-pocket/%2e%2e/%2e%2e/etc/passwd`);
  assert.ok(res.status === 403 || res.status === 404, `got ${res.status}`);
});

test('answers 405 to methods other than GET and HEAD', async () => {
  const res = await fetch(`${base}/quantum-pocket/package.json`, { method: 'POST' });
  assert.equal(res.status, 405);
});

test('never serves dot-paths such as .git/HEAD', async () => {
  const res = await fetch(`${base}/quantum-pocket/.git/HEAD`);
  assert.equal(res.status, 404);
});

test('never serves encoded dot-paths such as %2egit/HEAD', async () => {
  const res = await fetch(`${base}/quantum-pocket/%2egit/HEAD`);
  assert.equal(res.status, 404);
});

test('never serves a nested dot-segment such as tests/.x/y.js', async () => {
  const res = await fetch(`${base}/quantum-pocket/tests/.x/y.js`);
  assert.equal(res.status, 404);
});
