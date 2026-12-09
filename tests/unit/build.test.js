import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from '../../scripts/build.mjs';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SHA = 'abc123def456';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qp-build-'));
const out = path.join(tmp, 'dist');

after(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe('build', () => {
  test('rewrites index.html to the versioned folder and adds the build meta', () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(html, /<meta name="build" content="abc123def456">/);
    assert.match(html, /src="\.\/v\/abc123def456\/src\/main\.js"/);
    assert.match(html, /href="\.\/v\/abc123def456\/css\/base\.css"/);
    assert.equal(html.includes('"./src/'), false);
    assert.equal(html.includes('"./css/'), false);
  });

  test('keeps the import map on the vendored three.js folder', () => {
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(html, /"\.\/vendor\/three-0\.187\.0\/three\.module\.js"/);
    assert.equal(
      fs.existsSync(path.join(out, 'vendor/three-0.187.0/three.module.js')),
      true,
    );
  });

  test('copies src and css under v/<sha>/', () => {
    assert.equal(fs.existsSync(path.join(out, 'v', SHA, 'src/main.js')), true);
    assert.equal(fs.existsSync(path.join(out, 'v', SHA, 'css/base.css')), true);
  });

  test('uses one build sha for every versioned path', () => {
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    const shas = new Set([...html.matchAll(/\/v\/([^/"]+)\//g)].map((m) => m[1]));
    assert.deepEqual([...shas], [SHA]);
  });

  test('preloads the src modules and not the workers', () => {
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(html, /<link rel="modulepreload" href="\.\/v\/abc123def456\/src\/main\.js">/);
    assert.match(html, /<link rel="modulepreload" href="\.\/v\/abc123def456\/src\/ui\/shell\.js">/);
    assert.equal(html.includes('/src/workers/'), false);
  });

  test('a rebuild with a new sha leaves no file of the previous build', () => {
    build({ root: REPO_ROOT, out, sha: 'fff000fff000' });
    assert.equal(fs.existsSync(path.join(out, 'v', SHA)), false);
    assert.equal(fs.existsSync(path.join(out, 'v', 'fff000fff000', 'src/main.js')), true);
  });

  test('rejects a sha that is not lowercase hex of 7 to 40 characters', () => {
    assert.throws(() => build({ root: REPO_ROOT, out, sha: '../x' }), /invalid sha/);
    assert.throws(() => build({ root: REPO_ROOT, out, sha: 'ABC' }), /invalid sha/);
  });

  test('fails when index.html lacks a required marker', () => {
    const root = path.join(tmp, 'no-head');
    fs.mkdirSync(root);
    const real = fs.readFileSync(path.join(REPO_ROOT, 'index.html'), 'utf8');
    fs.writeFileSync(path.join(root, 'index.html'), real.replace('</head>', ''));
    assert.throws(() => build({ root, out, sha: SHA }), /missing/);
  });
});

describe('build output: service worker and manifest', () => {
  test('generates sw.js with the build sha and a precache list', () => {
    build({ root: REPO_ROOT, out, sha: SHA });
    const text = fs.readFileSync(path.join(out, 'sw.js'), 'utf8');
    assert.match(text, /^const BUILD = "abc123def456";$/m);
    assert.equal(/^export /m.test(text), false);
    assert.doesNotThrow(() => new vm.Script(text));
    const precache = JSON.parse(text.split('\n')[1].replace(/^const PRECACHE = /, '').replace(/;$/, ''));
    assert.ok(precache.includes('./v/abc123def456/src/main.js'));
    assert.ok(precache.includes('./vendor/three-0.187.0/three.module.js'));
  });

  test('copies the manifest with start_url at the relative root', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.webmanifest'), 'utf8'));
    assert.equal(manifest.start_url, './');
  });

  test('does not preload the service worker modules', () => {
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.equal(html.includes('/src/sw/'), false);
  });
});
