import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { beamLines, curve, judge, kind, points } from '../../src/chapters/ch07.js';
import { peakAngleDeg, runReadings, scanPeaks } from '../../src/chapters/ch07-scan.js';
import { kindOf } from '../../src/chapters/kinds.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch07.json');
const SEED = 7;
const SEEDS = 300;
const DEBROGLIE = 'debroglie';
const TRANSPARENT = 'transparent';

function scan(voltage, peakAt) {
  return [40, 45, 50, 55, 57.5, 60].map((x) => ({
    voltage,
    x,
    y: x === peakAt ? 10 : 1,
    sigma: 0,
  }));
}

describe('chapter 7 kind', () => {
  test('kindOf resolves the waves kind with 87 readings over the run', () => {
    assert.equal(kindOf(chapter), kind);
    assert.equal(kind.total(chapter), 87);
    assert.deepEqual(kind.domain(chapter), [30, 70]);
    assert.deepEqual(kind.range(chapter), [20, 90]);
    assert.deepEqual(kind.thumbKeys, { x: 'ch07.thumbX', y: 'ch07.thumbY' });
  });
});

describe('chapter 7 beam lines', () => {
  test('de Broglie has one line per run voltage at the engine angle', () => {
    const lines = beamLines(chapter, DEBROGLIE);
    assert.deepEqual(
      lines.map((l) => l.voltage),
      [54, 64, 44],
    );
    for (const line of lines) assert.equal(line.x, peakAngleDeg(chapter, line.voltage));
  });

  test('the voltages can be given', () => {
    const lines = beamLines(chapter, DEBROGLIE, [30, 48]);
    assert.equal(lines.length, 1);
    assert.equal(lines[0].voltage, 48);
  });

  test('transparent is one fixed line at 50 degrees', () => {
    assert.deepEqual(beamLines(chapter, TRANSPARENT), [{ voltage: null, x: 50 }]);
  });

  test('other formulas have no beam lines', () => {
    assert.deepEqual(beamLines(chapter, 'nope'), []);
  });
});

describe('chapter 7 curve', () => {
  test('transparent is a flat line at 50 degrees over the given voltages', () => {
    assert.deepEqual(curve(chapter, TRANSPARENT, [30, 50, 70]), [
      { x: 30, y: 50 },
      { x: 50, y: 50 },
      { x: 70, y: 50 },
    ]);
  });

  test('de Broglie keeps only the voltages above the first order threshold', () => {
    const line = curve(chapter, DEBROGLIE, [30, 32, 34, 54]);
    assert.deepEqual(
      line.map((p) => p.x),
      [34, 54],
    );
    assert.equal(line[1].y, peakAngleDeg(chapter, 54));
  });

  test('de Broglie on the default grid falls from above 32.5 V to between 20 and 90 degrees', () => {
    const line = curve(chapter, DEBROGLIE);
    assert.ok(line.length < 81);
    assert.ok(line[0].x > 32.5);
    assert.ok(line.every((p) => p.y >= 20 && p.y <= 90));
    assert.ok(line.every((p, k) => k === 0 || p.y < line[k - 1].y));
  });

  test('other formulas have no curve', () => {
    assert.deepEqual(curve(chapter, 'nope'), []);
  });
});

describe('chapter 7 judgement', () => {
  test('de Broglie holds on the nature run, transparent does not', () => {
    const measured = runReadings(chapter, SEED);
    const debroglie = judge(chapter, measured, DEBROGLIE);
    assert.equal(debroglie.holds, true);
    assert.deepEqual(debroglie.worst.peaks, scanPeaks(chapter, measured));
    assert.equal(debroglie.worst.moved, 12.5);
    assert.equal(judge(chapter, measured, TRANSPARENT).holds, false);
    assert.equal(judge(chapter, measured, 'nope').holds, false);
  });

  test('over 300 seeds de Broglie always holds and transparent never does', () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const measured = runReadings(chapter, seed);
      assert.equal(judge(chapter, measured, DEBROGLIE).holds, true, `seed ${seed}`);
      assert.equal(judge(chapter, measured, TRANSPARENT).holds, false, `seed ${seed}`);
    }
  });

  test('three scans peaking at the same angle hold transparent', () => {
    const measured = [...scan(54, 50), ...scan(64, 50), ...scan(44, 50)];
    assert.equal(judge(chapter, measured, TRANSPARENT).holds, true);
  });

  test('peaks at 50, 45 and 57.5 degrees hold de Broglie', () => {
    const measured = [...scan(54, 50), ...scan(64, 45), ...scan(44, 57.5)];
    assert.equal(judge(chapter, measured, DEBROGLIE).holds, true);
    assert.equal(judge(chapter, measured, TRANSPARENT).holds, false);
  });

  test('a peak at 50 degrees at 44 V fails de Broglie', () => {
    const measured = [...scan(54, 50), ...scan(64, 45), ...scan(44, 50)];
    assert.equal(judge(chapter, measured, DEBROGLIE).holds, false);
  });

  test('readings of one voltage only fail both', () => {
    const measured = scan(54, 50);
    assert.equal(judge(chapter, measured, DEBROGLIE).holds, false);
    assert.equal(judge(chapter, measured, TRANSPARENT).holds, false);
  });
});

describe('chapter 7 points', () => {
  test('the measured peaks in the drawings space', () => {
    assert.deepEqual(points(chapter, SEED), [
      { x: 54, y: 50, sigma: 0 },
      { x: 64, y: 45, sigma: 0 },
      { x: 44, y: 57.5, sigma: 0 },
    ]);
  });
});
