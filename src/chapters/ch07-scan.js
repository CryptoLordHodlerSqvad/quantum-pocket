import { collectorCurve, crystalPeakColatitude, deBroglieWavelength } from '../engine/waves.js';
import { createStream } from '../engine/rng.js';
import { gaussian } from './ch01.js';

export const DEG = Math.PI / 180;
export const ANGSTROM = 1e-10;

export function collectorModel(chapter) {
  const e = chapter.experiment;
  return Object.freeze({
    spacing: e.rowSpacingAngstrom * ANGSTROM,
    peakWidth: e.peakWidthDeg * DEG,
    centerVoltage: e.envelope.centerV,
    sigmaVoltage: e.envelope.sigmaV,
    peakToBackground: e.peakToBackground.clean,
  });
}

export function scanAngles(chapter) {
  const e = chapter.experiment;
  const [min, max] = e.collectorDeg;
  const step = e.run.scanStepDeg;
  const n = Math.round((max - min) / step) + 1;
  return Object.freeze(
    Array.from({ length: n }, (_, i) => Number((min + i * step).toFixed(6))),
  );
}

export function sweepIndex(chapter, voltage) {
  const { min, max, step } = chapter.experiment.sweep;
  const k = (voltage - min) / step;
  const index = Math.round(k);
  if (Math.abs(k - index) >= 1e-9 || index < 0 || index > Math.round((max - min) / step)) {
    throw new RangeError(`voltage ${voltage} V is not on the sweep`);
  }
  return index;
}

export function currentAt(chapter, angleDeg, voltage) {
  return collectorCurve(angleDeg * DEG, voltage, collectorModel(chapter));
}

export function readings(chapter, seed, voltage) {
  const { run } = chapter.experiment;
  const stream = createStream(seed, 'physics');
  const angles = scanAngles(chapter);
  const base = sweepIndex(chapter, voltage) * angles.length;
  return Object.freeze(
    angles.map((angle, i) =>
      Object.freeze({
        voltage,
        x: angle,
        y: currentAt(chapter, angle, voltage) + run.noise * gaussian(stream.event(base + i)),
        sigma: 0,
      }),
    ),
  );
}

export function runReadings(chapter, seed) {
  return Object.freeze(
    chapter.experiment.run.voltages.flatMap((voltage) => readings(chapter, seed, voltage)),
  );
}

export function highest(scan) {
  return scan.reduce((a, b) => (b.y > a.y ? b : a));
}

export function scanPeaks(chapter, measured) {
  return Object.freeze(
    chapter.experiment.run.voltages
      .filter((voltage) => measured.some((reading) => reading.voltage === voltage))
      .map((voltage) =>
        Object.freeze({
          voltage,
          x: highest(measured.filter((reading) => reading.voltage === voltage)).x,
        }),
      ),
  );
}

export function peakAngleDeg(chapter, voltage) {
  const peak = crystalPeakColatitude(voltage, collectorModel(chapter).spacing);
  return peak === null ? null : peak / DEG;
}

export function wavelengthAngstrom(voltage) {
  return deBroglieWavelength(voltage) / ANGSTROM;
}
