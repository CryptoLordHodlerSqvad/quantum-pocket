import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCRIPT = path.join(REPO_ROOT, 'scripts/release-check.sh');
const GIT = ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid'];

let tmp;

function git(...args) {
  const res = spawnSync('git', [...GIT, ...args], { cwd: tmp, encoding: 'utf8', timeout: 10000 });
  assert.equal(res.status, 0, res.stderr);
}

function check(...args) {
  return spawnSync('bash', [SCRIPT, ...args], { cwd: tmp, encoding: 'utf8', timeout: 10000 });
}

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qp-release-'));
  git('init', '-b', 'main');
  git('commit', '--allow-empty', '-m', 'a');
  git('tag', 'v1.0.0');
  git('tag', 'v1.2');
  git('checkout', '-b', 'dev');
  git('commit', '--allow-empty', '-m', 'b');
  git('tag', 'v1.1.0');
  git('tag', 'v1.1.0-rc.1');
});

after(() => {
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

describe('release-check', () => {
  test('a final tag on main deploys', () => {
    const res = check('v1.0.0', 'main');
    assert.equal(res.status, 0);
    assert.equal(res.stdout.trim(), 'deploy');
  });

  test('a final tag only on dev is refused', () => {
    const res = check('v1.1.0', 'main');
    assert.equal(res.status, 1);
    assert.match(res.stderr, /not on main/);
  });

  test('a release candidate tag never deploys', () => {
    const res = check('v1.1.0-rc.1', 'main');
    assert.equal(res.status, 0);
    assert.equal(res.stdout.trim(), 'no-deploy');
  });

  test('a tag that is not vX.Y.Z is refused', () => {
    assert.equal(check('v1.2', 'main').status, 1);
  });

  test('a missing tag is refused', () => {
    assert.equal(check('v9.9.9', 'main').status, 1);
  });

  test('no argument prints usage and exits 2', () => {
    const res = check();
    assert.equal(res.status, 2);
    assert.match(res.stderr, /usage: scripts\/release-check\.sh/);
  });
});
