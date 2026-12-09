import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectFiles, runGuards } from '../../scripts/guards/run.mjs';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const RUNNER = path.join(REPO_ROOT, 'scripts/guards/run.mjs');
const RANDOM_LINE = 'export const roll = () => Math.random();\n';

const tmpRoots = [];

function makeRoot(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qp-guards-'));
  tmpRoots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  }
  return root;
}

after(() => {
  for (const root of tmpRoots) fs.rmSync(root, { recursive: true, force: true });
});

describe('guards runner', () => {
  test('reports a Math.random line in src/engine and clears once it is removed', () => {
    const root = makeRoot({
      'src/engine/a.js': RANDOM_LINE,
      'scripts/guards/strings-allow.json': '[]\n',
    });
    assert.equal(runGuards(root).length, 1);

    fs.writeFileSync(path.join(root, 'src/engine/a.js'), '');
    assert.deepEqual(runGuards(root), []);
  });

  test('skips vendor and tools directories at any depth', () => {
    const root = makeRoot({
      'tmp/vendor/src/engine/a.js': RANDOM_LINE,
      'tmp/tools/src/engine/b.js': RANDOM_LINE,
      'vendor/src/engine/c.js': RANDOM_LINE,
      'tools/src/engine/d.js': RANDOM_LINE,
      'scripts/guards/strings-allow.json': '[]\n',
    });
    const paths = collectFiles(root).map((file) => file.path);
    assert.equal(
      paths.some((p) => p.startsWith('vendor/') || p.startsWith('tools/')),
      false,
    );
    assert.deepEqual(runGuards(root), []);
  });

  test('CLI exits 1 on a violation and 0 with guards: ok on a clean root', () => {
    const dirty = makeRoot({
      'src/engine/a.js': RANDOM_LINE,
      'scripts/guards/strings-allow.json': '[]\n',
    });
    const bad = spawnSync(process.execPath, [RUNNER, dirty], {
      encoding: 'utf8',
      timeout: 10000,
    });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Math\.random/);

    const clean = makeRoot({
      'src/engine/a.js': 'export const x = 1;\n',
      'scripts/guards/strings-allow.json': '[]\n',
    });
    const ok = spawnSync(process.execPath, [RUNNER, clean], {
      encoding: 'utf8',
      timeout: 10000,
    });
    assert.equal(ok.status, 0);
    assert.equal(ok.stdout.trim(), 'guards: ok');
  });

  test('walks a nested src/engine/tools directory and reports its violation', () => {
    const root = makeRoot({
      'src/engine/tools/a.js': RANDOM_LINE,
      'scripts/guards/strings-allow.json': '[]\n',
    });
    assert.equal(runGuards(root).length, 1);
  });

  test('reports a missing language in an i18n family', () => {
    const root = makeRoot({
      'i18n/ui.it.json': '{"action.next": "Avanti"}\n',
      'scripts/guards/strings-allow.json': '[]\n',
      'data/word-caps.json': '{"label": 12, "explorer": 40, "enthusiast": 70, "researcher": 120}\n',
      'data/forbidden-phrases.json': '{"concepts": []}\n',
    });
    const violations = runGuards(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /i18n\/ui\.en\.json: missing language/);
  });

  test('a root without data/forbidden-exemptions.json still runs', () => {
    const root = makeRoot({
      'i18n/ui.it.json': '{"action.next": "Avanti"}\n',
      'i18n/ui.en.json': '{"action.next": "Next"}\n',
      'scripts/guards/strings-allow.json': '[]\n',
      'data/word-caps.json': '{"label": 12, "explorer": 40, "enthusiast": 70, "researcher": 120}\n',
      'data/forbidden-phrases.json': '{"concepts": []}\n',
    });
    assert.deepEqual(runGuards(root), []);
  });

  test('the repo itself passes every guard', () => {
    assert.deepEqual(runGuards(REPO_ROOT), []);
  });
});
