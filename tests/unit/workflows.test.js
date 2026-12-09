import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const workflow = await readFile(`${root}.github/workflows/check-fast.yml`, 'utf8');

test('check-fast runs on pull requests to dev', () => {
  assert.ok(workflow.includes('pull_request'));
  assert.ok(workflow.includes('branches: [dev]'));
});

test('check-fast has read-only permissions', () => {
  assert.ok(workflow.includes('contents: read'));
});

test('check-fast runs the fast check with npm ci on the pinned Node', () => {
  assert.ok(workflow.includes('bash scripts/check.sh --fast'));
  assert.ok(workflow.includes('npm ci'));
  assert.ok(workflow.includes('node-version-file: .nvmrc'));
});

test('every action is pinned to a full commit SHA', () => {
  const uses = workflow.split('\n').filter((line) => line.includes('uses:'));
  assert.ok(uses.length > 0);
  for (const line of uses) {
    assert.match(line, /@[0-9a-f]{40}\b/);
  }
});

test('.nvmrc pins Node 22', async () => {
  const nvmrc = await readFile(`${root}.nvmrc`, 'utf8');
  assert.equal(nvmrc.trim(), '22');
});

const fullWorkflow = await readFile(`${root}.github/workflows/check.yml`, 'utf8');

test('check runs the full check on pull requests to dev with read-only permissions', () => {
  assert.ok(fullWorkflow.includes('branches: [dev]'));
  assert.ok(fullWorkflow.includes('contents: read'));
  assert.ok(fullWorkflow.includes('bash scripts/check.sh --full'));
});

test('check caches the Playwright browsers and installs system libraries', () => {
  assert.ok(fullWorkflow.includes('~/.cache/ms-playwright'));
  assert.ok(fullWorkflow.includes('playwright install-deps'));
});

test('every action in check is pinned to a full commit SHA', () => {
  const uses = fullWorkflow.split('\n').filter((line) => line.includes('uses:'));
  assert.ok(uses.length > 0);
  for (const line of uses) {
    assert.match(line, /@[0-9a-f]{40}\b/);
  }
});

const releaseGuard = await readFile(`${root}.github/workflows/release-guard.yml`, 'utf8');

test('release-guard runs on every v* tag with read-only permissions', () => {
  assert.ok(releaseGuard.includes("tags: ['v*']"));
  assert.ok(releaseGuard.includes('contents: read'));
});

test('release-guard checks the tag with the release script against origin/main', () => {
  assert.ok(releaseGuard.includes('fetch-depth: 0'));
  assert.ok(releaseGuard.includes('scripts/release-check.sh "$TAG" origin/main'));
});

test('release-guard runs the script from dev, not from the tagged commit', () => {
  assert.ok(releaseGuard.includes('ref: dev'));
});

test('release-guard never interpolates the ref name inside a run line', () => {
  const runLines = releaseGuard.split('\n').filter((line) => line.includes('run:'));
  for (const line of runLines) {
    assert.ok(!line.includes('${{ github.ref_name }}'));
  }
});

test('every action in release-guard is pinned to a full commit SHA', () => {
  const uses = releaseGuard.split('\n').filter((line) => line.includes('uses:'));
  assert.ok(uses.length > 0);
  for (const line of uses) {
    assert.match(line, /@[0-9a-f]{40}\b/);
  }
});
