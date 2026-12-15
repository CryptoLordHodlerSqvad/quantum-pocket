import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const ROLES = ['body', 'metal', 'detail', 'table'];
const COLOUR_LITERALS = [/0x[0-9a-f]{3,8}\b/i, /#[0-9a-f]{3,8}\b/i, /rgba?\(/, /hsla?\(/];
const EXCLUDED = 'ch02-explore.js';

const sceneDir = new URL('src/render/scenes/', root);
const sceneFiles = (await readdir(sceneDir))
  .filter((name) => /^ch.*\.js$/.test(name) && name !== EXCLUDED)
  .map((name) => new URL(name, sceneDir));
const benchFiles = ['src/render/bench-models.js', 'src/render/bench-detector.js'].map((path) => new URL(path, root));
const benchSources = await Promise.all(
  [...sceneFiles, ...benchFiles].map(async (url) => ({ name: url.pathname, text: await readFile(url, 'utf8') })),
);
const sceneSources = benchSources.slice(0, sceneFiles.length);
const benchModels = benchSources.find(({ name }) => name.endsWith('bench-models.js')).text;

function literalMatches(text) {
  return COLOUR_LITERALS.map((pattern) => text.match(pattern)).filter(Boolean).map((m) => m[0]);
}

function roleConstants(text) {
  const single = [...text.matchAll(/const\s+[A-Z_]+\s*=\s*'([^']*)'/g)].map((m) => m[1]);
  const lists = [...text.matchAll(/const\s+[A-Z_]+\s*=\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']*)'/g)]);
  return [...single, ...lists.map((m) => m[1])];
}

test('bench files carry no colour literal', () => {
  for (const { name, text } of benchSources) {
    for (const match of literalMatches(text)) {
      assert.fail(`${name} contains colour literal ${match}`);
    }
  }
});

test('bench scenes take their lights from benchLights()', () => {
  for (const { text } of sceneSources) {
    assert.ok(text.includes('benchLights()'));
    assert.ok(!text.includes('new HemisphereLight('));
    assert.ok(!text.includes('new DirectionalLight('));
  }
});

test('bench colour roles are one of the four roles', () => {
  const coloursBlock = benchModels.match(/COLOURS = Object\.freeze\(\{([^}]*)\}\)/)[1];
  const colours = [...coloursBlock.matchAll(/:\s*'([^']*)'/g)].map((m) => m[1]);
  const scenes = sceneSources.flatMap(({ text }) => roleConstants(text));
  for (const role of [...colours, ...scenes]) {
    assert.ok(ROLES.includes(role), `unknown role '${role}'`);
  }
});

test('the colour literal guard matches hex and rgb literals', () => {
  assert.ok(literalMatches("'0x5f6670'").length > 0);
  assert.ok(literalMatches("'#ffd65a'").length > 0);
});
