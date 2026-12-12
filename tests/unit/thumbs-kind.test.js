import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kind as ch01Kind } from '../../src/chapters/ch01.js';
import { kind as ch02Kind } from '../../src/chapters/ch02.js';

const readText = (path) => readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const readJson = async (path) => JSON.parse(await readText(path));

const ch01 = await readJson('../../data/chapters/ch01.json');
const ch02 = await readJson('../../data/chapters/ch02.json');

describe('chapter kinds describe their thumbnails', () => {
  test('chapter 1 spans its temperatures and the fixed signal range', () => {
    assert.deepEqual(ch01Kind.domain(ch01), [473.15, 1747.15]);
    assert.deepEqual(ch01Kind.range(), [0, 1.8]);
    assert.equal(ch01Kind.thumbKeys.x, 'chapter.thumbX');
  });

  test('chapter 2 spans the chart frequencies and the prediction axis', () => {
    assert.deepEqual(ch02Kind.domain(), [400, 800]);
    assert.deepEqual(ch02Kind.range(ch02), [0, 3]);
    assert.equal(ch02Kind.thumbKeys.x, 'ch02.thumbX');
  });
});

describe('hypothesis thumbnails go through the chapter kind', () => {
  test('curveThumb reads the kind and no longer the chapter 1 curve', async () => {
    const source = await readText('../../src/ui/thumbs.js');
    const start = source.indexOf('export function curveThumb');
    const end = source.indexOf('\n}\n', start);
    const body = source.slice(start, end);
    assert.ok(body.includes('kindOf(chapter)'));
    assert.ok(body.includes('kind.curve(chapter, hypothesis.formula'));
    assert.ok(!body.includes('curveData('));
  });

  test('chapter 1 curve takes the sample temperatures it is given', () => {
    const points = ch01Kind.curve(ch01, 'planck', [500, 600]);
    assert.equal(points.length, 2);
    assert.equal(points[0].x, 500);
    assert.equal(points[1].x, 600);
  });
});
