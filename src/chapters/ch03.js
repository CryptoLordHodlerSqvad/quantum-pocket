import {
  collisionDiameter,
  rutherfordFractionBeyond,
  rutherfordScale,
  scatteringsBeyond,
  thomsonAngle,
  thomsonLog10FractionBeyond,
} from '../engine/scattering.js';
import { createStream, uniform } from '../engine/rng.js';

export const DEG = Math.PI / 180;
export const MILLION = 1e6;
export const CHART_MAX_DEG = 150;
export const LOG_RANGE = Object.freeze([-1, 5]);
export const SIGMA_LIMIT = 4;

function angleGrid() {
  const grid = [];
  for (let i = 1; i <= 40; i += 1) grid.push(i * 0.25);
  for (let degrees = 11; degrees <= CHART_MAX_DEG; degrees += 1) grid.push(degrees);
  return Object.freeze(grid);
}

export const ANGLE_GRID = angleGrid();

export function foilScale(chapter) {
  const e = chapter.experiment;
  return rutherfordScale({
    atomsPerCm3: e.atomsPerCm3,
    thickness: e.thickness,
    collisionDiameter: collisionDiameter(e.alphaCharge, e.nuclearCharge, e.energyMeV),
  });
}

export function compoundWidth(chapter) {
  return chapter.experiment.multipleWidth * DEG;
}

export function total(chapter) {
  return chapter.experiment.alphas;
}

export function scatterings(chapter, seed) {
  return scatteringsBeyond(
    createStream(seed, 'physics'),
    total(chapter),
    Math.min(...chapter.experiment.angles) * DEG,
    foilScale(chapter),
  );
}

export function isBack(chapter, hit) {
  return hit.angle > chapter.experiment.beyond.angle * DEG;
}

export function coreAngle(chapter, seed, index) {
  return thomsonAngle(uniform(seed, 'effects', index), compoundWidth(chapter));
}

export function log10PerMillion(chapter, formula, angleDeg) {
  if (formula === 'rutherford') {
    return Math.log10(MILLION * rutherfordFractionBeyond(angleDeg * DEG, foilScale(chapter)));
  }
  if (formula === 'thomson') {
    return Math.log10(MILLION) + thomsonLog10FractionBeyond(angleDeg * DEG, compoundWidth(chapter));
  }
  return null;
}

export function curve(chapter, formula, grid = ANGLE_GRID) {
  if (log10PerMillion(chapter, formula, 1) === null) return [];
  return grid.filter((x) => x > 0).map((x) => ({ x, y: log10PerMillion(chapter, formula, x) }));
}

export function measuredPoints(chapter, hits) {
  const points = [];
  for (const angleDeg of chapter.experiment.angles) {
    const count = hits.filter((hit) => hit.angle > angleDeg * DEG).length;
    if (count > 0) {
      points.push(
        Object.freeze({
          x: angleDeg,
          y: Math.log10((count * MILLION) / total(chapter)),
          sigma: Math.LOG10E / Math.sqrt(count),
          count,
        }),
      );
    }
  }
  return Object.freeze(points);
}

export function points(chapter, seed) {
  return measuredPoints(chapter, scatterings(chapter, seed));
}

export function expectedBeyond(chapter, formula) {
  const beyond = chapter.experiment.beyond.angle * DEG;
  if (formula === 'thomson') {
    return total(chapter) * 10 ** thomsonLog10FractionBeyond(beyond, compoundWidth(chapter));
  }
  return total(chapter) * rutherfordFractionBeyond(beyond, foilScale(chapter));
}

function verdictFor(chapter, count, formula) {
  const expected = expectedBeyond(chapter, formula);
  const log = thomsonLog10FractionBeyond(chapter.experiment.beyond.angle * DEG, compoundWidth(chapter));
  return Object.freeze({
    holds: Math.abs(count - expected) <= SIGMA_LIMIT * Math.sqrt(expected),
    count,
    expected,
    total: total(chapter),
    zeros: count > 0 ? Math.round(Math.log10(count / total(chapter)) - log) : null,
    thomson: Math.round(-log),
  });
}

export function judge(chapter, hits, formula) {
  const count = hits.filter((hit) => isBack(chapter, hit)).length;
  return verdictFor(chapter, count, formula);
}

export function judgePoints(chapter, points, formula) {
  const beyond = points.find((point) => point.x === chapter.experiment.beyond.angle);
  return verdictFor(chapter, beyond ? beyond.count : 0, formula);
}

export function answer(chapter, hits) {
  const count = hits.filter((hit) => isBack(chapter, hit)).length;
  return {
    value: (count * MILLION) / total(chapter),
    error: (Math.sqrt(count) * MILLION) / total(chapter),
    params: {},
  };
}

export const kind = Object.freeze({
  total,
  points,
  curve,
  judge: judgePoints,
  domain: () => [0, CHART_MAX_DEG],
  range: () => LOG_RANGE,
  thumbKeys: Object.freeze({ x: 'ch03.thumbX', y: 'ch03.thumbY' }),
});
