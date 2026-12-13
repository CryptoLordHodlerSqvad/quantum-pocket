import { ELECTRON_REST_ENERGY_MEV, kineticFromMomentum, PROTON_REST_ENERGY_MEV, trackRadiusCm } from '../engine/cloud-chamber.js';
import { protonRangeAirCm } from '../engine/range-air.js';
import { arcPoints, chamberRadiusCm, exitLength } from './ch09-track.js';

export { snap } from './ch07-explore.js';

export const PARTICLES = Object.freeze(['positron', 'proton']);

export const REST_ENERGY = Object.freeze({
  positron: ELECTRON_REST_ENERGY_MEV,
  proton: PROTON_REST_ENERGY_MEV,
});

export function startSetting(chapter) {
  const { explore } = chapter;
  return Object.freeze({
    particle: 'positron',
    fieldGauss: explore.fieldGauss.start,
    momentum: explore.momentumMeV.start,
  });
}

export function radiusCm({ fieldGauss, momentum }) {
  return trackRadiusCm(momentum, fieldGauss);
}

export function kineticMeV({ particle, momentum }) {
  return kineticFromMomentum(momentum, REST_ENERGY[particle]);
}

export function rangeCm(setting) {
  return setting.particle === 'proton' ? protonRangeAirCm(kineticMeV(setting)) : null;
}

export function entryArc(chapter, setting) {
  return Object.freeze({
    x: 0,
    y: -chamberRadiusCm(chapter),
    dx: 0,
    dy: 1,
    radius: radiusCm(setting),
    turn: 1,
  });
}

export function trackEnd(chapter, setting) {
  const wall = exitLength(entryArc(chapter, setting), chamberRadiusCm(chapter));
  const range = rangeCm(setting);
  const stops = range !== null && range < wall;
  return Object.freeze({ length: stops ? range : wall, stops, range, wall });
}

export function exploreTrack(chapter, setting) {
  return arcPoints(entryArc(chapter, setting), trackEnd(chapter, setting).length);
}

function radiusMatches(setting, fieldGauss, targetCm, tolerance) {
  return setting.fieldGauss === fieldGauss && Math.abs(radiusCm(setting) - targetCm) <= tolerance * targetCm;
}

function isDone(challenge, setting, tolerance) {
  const { params } = challenge;
  switch (challenge.type) {
    case 'radius':
      return radiusMatches(setting, params.fieldGauss, challenge.radiusCm, tolerance);
    case 'match':
      return setting.particle === 'proton' && radiusMatches(setting, params.fieldGauss, params.radiusCm, tolerance);
    default:
      throw new RangeError(`unknown challenge type ${challenge.type}`);
  }
}

export function challengesDone(chapter, setting) {
  const { challenges, radiusTolerance } = chapter.explore;
  return challenges.filter((challenge) => isDone(challenge, setting, radiusTolerance)).map((challenge) => challenge.id);
}
