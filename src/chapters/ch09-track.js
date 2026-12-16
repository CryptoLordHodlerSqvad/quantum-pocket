import {
  ELECTRON_REST_ENERGY_MEV,
  kineticFromMomentum,
  momentumFromRigidity,
  PROTON_REST_ENERGY_MEV,
  trackRadiusCm,
} from '../engine/cloud-chamber.js';
import { electronEnergyAfterLeadMeV } from '../engine/lead-loss.js';
import { protonRangeAirCm } from '../engine/range-air.js';
import { createStream } from '../engine/rng.js';
import { gaussian } from './ch01.js';

export const DEG = Math.PI / 180;
export const PATH_SAMPLES = 48;
export const WALL_STEP_CM = 0.05;
export const BISECT_STEPS = 40;

export function chamberRadiusCm(chapter) {
  return chapter.experiment.chamberDiameterCm / 2;
}

export function plateHalfCm(chapter) {
  return chapter.experiment.leadMm / 20;
}

function momentumAfterLead(chapter, momentum) {
  const total = Math.hypot(momentum, ELECTRON_REST_ENERGY_MEV);
  const exit = electronEnergyAfterLeadMeV(total, chapter.experiment.leadMm / 10);
  return Math.sqrt(exit ** 2 - ELECTRON_REST_ENERGY_MEV ** 2);
}

export function momentumBelow(chapter) {
  const e = chapter.experiment;
  if (typeof e.hRhoBelowGaussCm === 'number') return momentumFromRigidity(e.hRhoBelowGaussCm);
  return momentumAfterLead(chapter, momentumAbove(chapter));
}

export function momentumAbove(chapter) {
  const e = chapter.experiment;
  return momentumFromRigidity(e.electronEntersGaussCm ?? e.hRhoAboveGaussCm);
}

export function radiusBelowCm(chapter) {
  return trackRadiusCm(momentumBelow(chapter), chapter.experiment.fieldGauss);
}

export function radiusAboveCm(chapter) {
  return trackRadiusCm(momentumAbove(chapter), chapter.experiment.fieldGauss);
}

export function protonKineticMeV(chapter) {
  return kineticFromMomentum(momentumAbove(chapter), PROTON_REST_ENERGY_MEV);
}

export function protonRangeCm(chapter) {
  return protonRangeAirCm(protonKineticMeV(chapter));
}

export function arcPoint(arc, s) {
  const { x, y, dx, dy, radius, turn } = arc;
  const cx = x - turn * radius * dy;
  const cy = y + turn * radius * dx;
  const a = (turn * s) / radius;
  const rx = x - cx;
  const ry = y - cy;
  return {
    x: cx + rx * Math.cos(a) - ry * Math.sin(a),
    y: cy + rx * Math.sin(a) + ry * Math.cos(a),
  };
}

export function arcPoints(arc, length, samples = PATH_SAMPLES) {
  return Object.freeze(
    Array.from({ length: samples + 1 }, (_, i) => Object.freeze(arcPoint(arc, (length * i) / samples))),
  );
}

function isOutside(arc, s, wallRadius) {
  const p = arcPoint(arc, s);
  return Math.hypot(p.x, p.y) >= wallRadius;
}

function bisectExit(arc, inside, outside, wallRadius) {
  let lo = inside;
  let hi = outside;
  for (let i = 0; i < BISECT_STEPS; i += 1) {
    const mid = (lo + hi) / 2;
    if (isOutside(arc, mid, wallRadius)) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function exitLength(arc, wallRadius) {
  const limit = 2 * Math.PI * arc.radius;
  for (let k = 1; k * WALL_STEP_CM <= limit; k += 1) {
    const s = k * WALL_STEP_CM;
    if (isOutside(arc, s, wallRadius)) return bisectExit(arc, s - WALL_STEP_CM, s, wallRadius);
  }
  return null;
}

export function crossing(chapter) {
  const e = chapter.experiment;
  const tilt = e.crossing.tiltDeg * DEG;
  const h = plateHalfCm(chapter);
  const x0 = e.crossing.xCm;
  const shift = h * Math.tan(tilt);
  return Object.freeze({
    dx: Math.sin(tilt),
    dy: Math.cos(tilt),
    low: Object.freeze({ x: x0 - shift, y: -h }),
    high: Object.freeze({ x: x0 + shift, y: h }),
  });
}

export function upperArc(chapter) {
  const { high, dx, dy } = crossing(chapter);
  return Object.freeze({ x: high.x, y: high.y, dx, dy, radius: radiusAboveCm(chapter), turn: 1 });
}

export function lowerArc(chapter) {
  const { low, dx, dy } = crossing(chapter);
  return Object.freeze({ x: low.x, y: low.y, dx: -dx, dy: -dy, radius: radiusBelowCm(chapter), turn: -1 });
}

export function lowerLengthCm(chapter) {
  return exitLength(lowerArc(chapter), chamberRadiusCm(chapter));
}

export function trackPath(chapter, aboveCm = chapter.experiment.trackAboveCm) {
  return Object.freeze([
    ...[...arcPoints(lowerArc(chapter), lowerLengthCm(chapter))].reverse(),
    ...arcPoints(upperArc(chapter), aboveCm),
  ]);
}

export function mirrored(points) {
  return Object.freeze(points.map((p) => Object.freeze({ x: p.x, y: -p.y })));
}

export function hypothesisPath(chapter, id) {
  const paths = {
    positive: () => trackPath(chapter),
    electron: () => mirrored(trackPath(chapter)),
    proton: () => trackPath(chapter, protonRangeCm(chapter)),
  };
  return Object.hasOwn(paths, id) ? paths[id]() : Object.freeze([]);
}

export function markPath(chapter, cm) {
  return arcPoints(upperArc(chapter), cm);
}

function spotsOn(arc, length, spacing) {
  const n = Math.floor(length / spacing);
  return Array.from({ length: n + 1 }, (_, k) => arcPoint(arc, k * spacing));
}

function dropletSpots(chapter) {
  const { run, trackAboveCm } = chapter.experiment;
  const lower = spotsOn(lowerArc(chapter), lowerLengthCm(chapter), run.dropletSpacingCm);
  const upper = spotsOn(upperArc(chapter), trackAboveCm, run.dropletSpacingCm);
  if (typeof chapter.experiment.electronEntersGaussCm === 'number') return [...upper.reverse(), ...lower];
  return [...lower, ...upper];
}

export function droplets(chapter, seed) {
  const { run } = chapter.experiment;
  const effects = createStream(seed, 'effects');
  const spots = dropletSpots(chapter);
  return Object.freeze(
    spots.map((p, j) => {
      const ev = effects.event(j);
      return Object.freeze({
        x: p.x + run.dropletJitterCm * gaussian(ev),
        y: p.y + run.dropletJitterCm * gaussian(ev),
      });
    }),
  );
}
