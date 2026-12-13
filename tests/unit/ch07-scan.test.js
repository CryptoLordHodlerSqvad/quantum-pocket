import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  DEG,
  currentAt,
  highest,
  peakAngleDeg,
  readings,
  runReadings,
  scanAngles,
  scanPeaks,
  sweepIndex,
  wavelengthAngstrom,
} from '../../src/chapters/ch07-scan.js';

const readJson = async (path) =>
  JSON.parse(await readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8'));

const chapter = await readJson('../../data/chapters/ch07.json');
const golden = await readJson('../../tests/physics/golden.json');
const WAVES = golden.waves;
const SEED = 7;

describe('chapter 7 scan angles', () => {
  test('29 angles from 20 to 90 degrees in steps of 2.5, frozen', () => {
    const angles = scanAngles(chapter);
    assert.equal(angles.length, 29);
    assert.equal(angles[0], 20);
    assert.equal(angles[12], 50);
    assert.equal(angles[28], 90);
    for (let i = 1; i < angles.length; i += 1) {
      assert.ok(Math.abs(angles[i] - angles[i - 1] - 2.5) <= 1e-9);
    }
    assert.ok(Object.isFrozen(angles));
  });
});

describe('chapter 7 sweep index', () => {
  test('voltages on the 2 V sweep map to their index', () => {
    assert.equal(sweepIndex(chapter, 54), 12);
    assert.equal(sweepIndex(chapter, 64), 17);
    assert.equal(sweepIndex(chapter, 44), 7);
    assert.equal(sweepIndex(chapter, 30), 0);
    assert.equal(sweepIndex(chapter, 70), 20);
  });

  test('voltages off the sweep or outside it throw a RangeError naming the voltage', () => {
    for (const voltage of [55, 72, 28]) {
      assert.throws(() => sweepIndex(chapter, voltage), (error) => {
        assert.ok(error instanceof RangeError);
        assert.ok(error.message.includes(String(voltage)));
        return true;
      });
    }
  });
});

describe('chapter 7 peak and wavelength against the golden values', () => {
  test('the crystal peak colatitude matches each golden case', () => {
    for (const c of WAVES.crystal_peak.cases) {
      const tolerance = Math.abs(c.value) * WAVES.crystal_peak.tolerance.relative;
      assert.ok(Math.abs(peakAngleDeg(chapter, c.voltage) - c.value) <= tolerance, `${c.voltage} V`);
    }
  });

  test('below the first-order threshold there is no peak', () => {
    assert.equal(peakAngleDeg(chapter, 30), null);
  });

  test('the de Broglie wavelength at 54 V matches the golden value', () => {
    const golden54 = WAVES.debroglie_54V;
    const tolerance = Math.abs(golden54.value) * golden54.tolerance.relative;
    assert.ok(Math.abs(wavelengthAngstrom(54) * 1e-10 - golden54.value) <= tolerance);
  });
});

describe('chapter 7 collector current', () => {
  test('below the threshold only the cos background is left', () => {
    assert.ok(Math.abs(currentAt(chapter, 20, 30) - Math.cos(20 * DEG)) <= 1e-12);
  });

  test('the beam at 50 degrees and 54 V is between 4.4 and 4.42', () => {
    const y = currentAt(chapter, 50, 54);
    assert.ok(y > 4.4 && y < 4.42);
  });

  test('the background at 90 degrees is finite and below 0.01', () => {
    const y = currentAt(chapter, 90, 54);
    assert.ok(Number.isFinite(y) && y < 0.01);
  });

  test('without noise the highest reading is at 50, 45 and 57.5 degrees', () => {
    const peakOf = (voltage) =>
      highest(scanAngles(chapter).map((x) => ({ x, y: currentAt(chapter, x, voltage) }))).x;
    assert.equal(peakOf(54), 50);
    assert.equal(peakOf(64), 45);
    assert.equal(peakOf(44), 57.5);
  });
});

describe('chapter 7 readings', () => {
  const noise = chapter.experiment.run.noise;

  test('29 frozen readings at the scan angles with sigma 0', () => {
    const scan = readings(chapter, SEED, 54);
    assert.equal(scan.length, 29);
    assert.ok(Object.isFrozen(scan));
    scan.forEach((reading, i) => {
      assert.ok(Object.isFrozen(reading));
      assert.equal(reading.voltage, 54);
      assert.equal(reading.x, scanAngles(chapter)[i]);
      assert.equal(reading.sigma, 0);
    });
  });

  test('same seed gives the same scan, another seed different ones', () => {
    assert.deepEqual(readings(chapter, SEED, 54), readings(chapter, SEED, 54));
    assert.notDeepEqual(readings(chapter, SEED, 54), readings(chapter, 8, 54));
  });

  test('each reading stays within 6 noise widths of the engine current', () => {
    for (const reading of readings(chapter, SEED, 54)) {
      assert.ok(Math.abs(reading.y - currentAt(chapter, reading.x, 54)) < 6 * noise);
    }
  });

  test('the noise of 64 V differs from the noise of 54 V', () => {
    const noiseOf = (voltage) =>
      readings(chapter, SEED, voltage).map((r) => r.y - currentAt(chapter, r.x, voltage));
    assert.notDeepEqual(noiseOf(64), noiseOf(54));
  });
});

describe('chapter 7 run and peaks', () => {
  test('the run is 87 readings: 54 V, then 64 V, then 44 V', () => {
    const run = runReadings(chapter, SEED);
    assert.equal(run.length, 87);
    assert.deepEqual(run.slice(0, 29), readings(chapter, SEED, 54));
    assert.deepEqual(run.slice(29, 58), readings(chapter, SEED, 64));
    assert.deepEqual(run.slice(58, 87), readings(chapter, SEED, 44));
  });

  test('the highest reading picks the first of tied values', () => {
    const scan = [
      { x: 1, y: 2 },
      { x: 2, y: 5 },
      { x: 3, y: 5 },
    ];
    assert.deepEqual(highest(scan), { x: 2, y: 5 });
  });

  test('the scan peaks of the run sit at 50, 45 and 57.5 degrees', () => {
    assert.deepEqual(scanPeaks(chapter, runReadings(chapter, SEED)), [
      { voltage: 54, x: 50 },
      { voltage: 64, x: 45 },
      { voltage: 44, x: 57.5 },
    ]);
  });

  test('a single scan gives one peak at its voltage', () => {
    const peaks = scanPeaks(chapter, readings(chapter, SEED, 64));
    assert.equal(peaks.length, 1);
    assert.equal(peaks[0].voltage, 64);
  });
});
