import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const CHAPTERS = Array.from({ length: 11 }, (_, index) => `ch${String(index + 1).padStart(2, '0')}`);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'));
}

for (const chapter of CHAPTERS) {
  test(`${chapter}: every formula a hypothesis cites has a spoken text in en and it`, async () => {
    const data = await readJson(`data/chapters/${chapter}.json`);
    const keys = (data.hypotheses ?? [])
      .filter((hypothesis) => hypothesis.formula)
      .map((hypothesis) => `${data.id}.formula.${hypothesis.formula}`);
    for (const lang of ['en', 'it']) {
      const dictionary = await readJson(`i18n/${chapter}.${lang}.json`);
      for (const key of keys) {
        assert.equal(typeof dictionary[key], 'string', `${lang} ${key}`);
        assert.notEqual(dictionary[key].trim(), '', `${lang} ${key}`);
      }
    }
  });
}

test('the hypothesis card decides the formula by depth and passes no formula param', async () => {
  const source = await readFile(new URL('src/ui/hypothesis-card.js', root), 'utf8');
  assert.ok(source.includes('formulaShown('));
  assert.ok(!source.includes('formula: formulaText'));
});
