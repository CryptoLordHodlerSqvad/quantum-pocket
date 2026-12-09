import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkEnginePurity } from '../../scripts/guards/engine-purity.mjs';

test('engine importing ui is a violation on its line', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/a.js', text: "import { x } from '../ui/y.js';" },
  ]);
  assert.equal(v.length, 1);
  assert.match(v[0], /src\/engine\/a\.js:1:/);
});

test('engine importing three is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/b.js', text: "import * as T from 'three';" },
  ]);
  assert.equal(v.length, 1);
});

test('engine importing three addons is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/b.js', text: "import { O } from 'three/addons/x.js';" },
  ]);
  assert.equal(v.length, 1);
});

test('Math.random on line 2 is reported with its line number', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/c.js', text: 'const a = 1;\nconst r = Math.random();' },
  ]);
  assert.equal(v.length, 1);
  assert.match(v[0], /:2:/);
});

test('Date.now is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/c.js', text: 'const t = Date.now();' },
  ]);
  assert.equal(v.length, 1);
  assert.match(v[0], /:1:/);
});

test('innerHTML is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/c.js', text: 'const a = 1;\nconst b = 2;\nel.innerHTML = s;' },
  ]);
  assert.equal(v.length, 1);
  assert.match(v[0], /:3:/);
});

test('export from render is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/d.js', text: "export { f } from '../render/r.js';" },
  ]);
  assert.equal(v.length, 1);
});

test('clean engine file importing a relative module has no violations', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/ok.js', text: "import { next } from './rng.js';\nexport const v = next();" },
  ]);
  assert.deepEqual(v, []);
});

test('ui file using Math.random is outside the engine and not checked', () => {
  const v = checkEnginePurity([
    { path: 'src/ui/c.js', text: 'const r = Math.random();' },
  ]);
  assert.deepEqual(v, []);
});

test('multi-line engine import is reported on the specifier line', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/m.js', text: "import {\n  x\n} from '../ui/y.js';" },
  ]);
  assert.equal(v.length, 1);
  assert.match(v[0], /src\/engine\/m\.js:3:/);
});

test('dynamic import of render from engine is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/m.js', text: "const m = await import('../render/r.js');" },
  ]);
  assert.equal(v.length, 1);
});

test('bare side-effect import of three from engine is a violation', () => {
  const v = checkEnginePurity([
    { path: 'src/engine/m.js', text: "import 'three';" },
  ]);
  assert.equal(v.length, 1);
});
