import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { kind } from '../../src/chapters/ch07.js';
import {
  formulaVoltage,
  isVoltageScan,
  natureCentre,
  scanVoltages,
  voltageCurve,
  voltageJudge,
} from '../../src/chapters/ch07-voltage-scan.js';
import { runStep } from '../../src/chapters/steps.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch07.json');
const january = chapter.steps.find((s) => s.id === 'january');
const scope = { ...chapter, experiment: january.experiment };
const SEEDS = 300;
const DEBROGLIE = 'debroglie';
const TRANSPARENT = 'transparent';

describe('chapter 7 voltage scan: january', () => {
  test('the scan runs from 50 to 96 V in 24 steps', () => {
    const voltages = scanVoltages(scope);
    assert.equal(voltages.length, 24);
    assert.equal(voltages[0], 50);
    assert.equal(voltages.at(-1), 96);
  });

  test('the formula voltage is near the 78 V of the step', () => {
    assert.ok(Math.abs(formulaVoltage(scope) - january.params.voltage) < 1);
  });

  test('the nature centre sits near 67 V, below the formula', () => {
    assert.ok(Math.abs(natureCentre(scope) - 67.2) < 0.5);
  });

  test('over 300 seeds the de Broglie judgement fails with the peak between 62 and 72 V', () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const { holds, worst } = runStep(chapter, january, seed);
      assert.equal(holds, false, `seed ${seed}`);
      assert.ok(worst.peakVoltage >= 62 && worst.peakVoltage <= 72, `seed ${seed}`);
    }
  });

  test('the law curve peaks within 2 V of the formula voltage', () => {
    const { curve } = runStep(chapter, january, 1);
    const top = curve.reduce((a, b) => (b.y > a.y ? b : a));
    assert.ok(Math.abs(top.x - formulaVoltage(scope)) <= 2);
  });

  test('the curve is empty for a formula with no beam', () => {
    assert.deepEqual(voltageCurve(scope, TRANSPARENT, [60, 78]), []);
  });

  test('a peak at 78 V holds de Broglie and not transparent', () => {
    const measured = [{ x: 78, y: 1, sigma: 0 }];
    assert.equal(voltageJudge(scope, measured, DEBROGLIE).holds, true);
    assert.equal(voltageJudge(scope, measured, TRANSPARENT).holds, false);
  });

  test('no readings give no peak and no hold', () => {
    assert.deepEqual(voltageJudge(scope, [], DEBROGLIE), {
      holds: false,
      worst: { peakVoltage: null, expectedVoltage: formulaVoltage(scope) },
    });
  });

  test('the chapter kind dispatches to the voltage scan only for january', () => {
    assert.equal(isVoltageScan(january.experiment), true);
    assert.equal(isVoltageScan(chapter.experiment), false);
    assert.deepEqual(kind.domain(scope), [50, 96]);
    assert.deepEqual(kind.range(scope), [0, 1]);
  });
});
