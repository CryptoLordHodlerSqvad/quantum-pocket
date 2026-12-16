import { collectorCurve } from '../engine/waves.js';
import { gratingVoltage, layerResonanceVoltage } from '../engine/waves-voltage.js';
import { createStream } from '../engine/rng.js';
import { gaussian } from './ch01.js';
import { ANGSTROM, DEG } from './ch07-scan.js';

export function isVoltageScan(experiment) {
  return experiment.voltageScan !== undefined;
}

export function scanVoltages(chapter) {
  const { min, max, step } = chapter.experiment.voltageScan;
  const n = Math.round((max - min) / step) + 1;
  return Object.freeze(Array.from({ length: n }, (_, i) => min + i * step));
}

export function formulaVoltage(chapter) {
  const e = chapter.experiment;
  return gratingVoltage(e.collectorFixedDeg * DEG, e.rowSpacingAngstrom * ANGSTROM);
}

export function natureCentre(chapter) {
  const e = chapter.experiment;
  return layerResonanceVoltage(
    e.layerOrderThirds / 3,
    e.rowSpacingAngstrom * ANGSTROM,
    e.layerSpacingAngstrom * ANGSTROM,
    e.innerPotentialV,
  );
}

function currentAt(chapter, voltage, centre) {
  const e = chapter.experiment;
  return collectorCurve(e.collectorFixedDeg * DEG, voltage, {
    spacing: e.rowSpacingAngstrom * ANGSTROM,
    peakWidth: e.peakWidthDeg * DEG,
    centerVoltage: centre,
    sigmaVoltage: e.envelope.sigmaV,
    peakToBackground: e.peakToBackground.clean,
  });
}

export function voltagePoints(chapter, seed) {
  const stream = createStream(seed, 'physics');
  const centre = natureCentre(chapter);
  return Object.freeze(
    scanVoltages(chapter).map((voltage, i) =>
      Object.freeze({
        x: voltage,
        y: currentAt(chapter, voltage, centre) + chapter.experiment.noise * gaussian(stream.event(i)),
        sigma: 0,
      }),
    ),
  );
}

export function voltageCurve(chapter, formula, xs) {
  if (formula !== 'debroglie') return [];
  const centre = formulaVoltage(chapter);
  return xs.map((x) => ({ x, y: currentAt(chapter, x, centre) }));
}

function highestPoint(points) {
  return points.reduce((a, b) => (b.y > a.y ? b : a));
}

export function voltageJudge(chapter, points, formula) {
  const expectedVoltage = formulaVoltage(chapter);
  const peakVoltage = points.length === 0 ? null : highestPoint(points).x;
  const holds =
    formula === 'debroglie' &&
    peakVoltage !== null &&
    Math.abs(peakVoltage - expectedVoltage) <= chapter.experiment.toleranceV;
  return { holds, worst: { peakVoltage, expectedVoltage } };
}

export function voltageDomain(chapter) {
  const { min, max } = chapter.experiment.voltageScan;
  return [min, max];
}
