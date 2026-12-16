import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const check = await readFile(`${root}.github/workflows/check.yml`, 'utf8');
const deploy = await readFile(`${root}.github/workflows/deploy.yml`, 'utf8');
const config = await readFile(`${root}playwright.config.js`, 'utf8');
const script = await readFile(`${root}scripts/check.sh`, 'utf8');

test('check.yml is callable and runs the sharded e2e matrix with fail-fast off', () => {
  assert.ok(check.includes('workflow_call:'));
  assert.ok(check.includes('fail-fast: false'));
  assert.ok(check.includes('project: [webkit-it, webkit-en, chromium-it, chromium-en]'));
  assert.ok(check.includes('shard: [1, 2, 3]'));
  assert.ok(check.includes('bash scripts/check.sh --full --project="$PROJECT" --shard="$SHARD/3"'));
});

test('the CI matrix lists exactly the Playwright projects of the config', () => {
  const configNames = [...config.matchAll(/name: '([^']+)'/g)].map((match) => match[1]);
  const matrix = check.match(/project: \[([^\]]+)\]/)[1].split(', ');
  assert.deepEqual([...matrix].sort(), [...configNames].sort());
});

test('check.yml has a full job that needs every e2e shard and fails on any failure', () => {
  const fullJob = check.slice(check.indexOf('\n  full:'));
  assert.ok(fullJob.includes('needs: e2e'));
  assert.ok(fullJob.includes('if: ${{ always() }}'));
  assert.ok(fullJob.includes('test "$RESULT" = success'));
  assert.ok(fullJob.includes('RESULT: ${{ needs.e2e.result }}'));
  assert.ok(!fullJob.includes('run: test "${{'));
});

test('deploy calls the check workflow before the build and no longer installs Playwright', () => {
  assert.ok(deploy.includes('needs: check'));
  assert.ok(!deploy.includes('playwright install'));
});

test('check.sh forwards the extra arguments to Playwright', () => {
  assert.ok(script.includes('npx --no-install playwright test "${@:2}"'));
});

test('the e2e job name shows the same shard total as the --shard flag', () => {
  assert.ok(check.includes('name: e2e ${{ matrix.project }} ${{ matrix.shard }}/3'));
  assert.ok(check.includes('--shard="$SHARD/3"'));
});

test('deploy calls only the local check workflow without a SHA', () => {
  const localUses = deploy.split('\n').filter((line) => line.includes('uses: ./'));
  assert.deepEqual(localUses, ['    uses: ./.github/workflows/check.yml']);
});
