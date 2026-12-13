import { angularSpread, deBroglieWavelength, gaussianSlitHit } from '../engine/waves.js';
import { createStream } from '../engine/rng.js';
import { DEG } from './ch07-scan.js';

export const NANOMETRE = 1e-9;

const SAME_EPSILON = 1e-9;

function same(a, b) {
  return Math.abs(a - b) < SAME_EPSILON;
}

export function spreadDeg(voltage, sigmaNm) {
  return angularSpread(deBroglieWavelength(voltage), sigmaNm * NANOMETRE) / DEG;
}

export function startSetting(chapter) {
  return Object.freeze({
    voltage: chapter.explore.voltage.start,
    sigmaNm: chapter.explore.sigmaNm.start,
  });
}

export function snap({ min, max, step }, value) {
  const k = Math.round((value - min) / step);
  const stepped = Number((min + k * step).toFixed(6));
  return Math.min(max, Math.max(min, stepped));
}

export function hitsMm(chapter, voltage, sigmaNm) {
  const { electrons, seed, screenCm, screenHalfWidthMm } = chapter.explore;
  const physics = createStream(seed, 'physics');
  const effects = createStream(seed, 'effects');
  const sigmaTheta = spreadDeg(voltage, sigmaNm) * DEG;
  const screenDistance = screenCm / 100;
  const hits = [];
  for (let i = 0; i < electrons; i += 1) {
    const metres = gaussianSlitHit(physics, i, { sigmaTheta, screenDistance });
    if (metres === null) continue;
    const x = metres * 1000;
    if (Math.abs(x) > screenHalfWidthMm) continue;
    hits.push(Object.freeze({ x, y: effects.event(i).next() }));
  }
  return Object.freeze(hits);
}

function isDone(challenge, { voltage, sigmaNm }, start) {
  switch (challenge.type) {
    case 'spreadRatio':
      return (
        Math.abs(spreadDeg(voltage, sigmaNm) / spreadDeg(voltage, start.sigmaNm) - challenge.ratio) <=
        challenge.tolerance
      );
    case 'spreadTarget':
      return Math.abs(spreadDeg(voltage, sigmaNm) - challenge.spreadDeg) <= challenge.tolerance;
    case 'voltageRatio':
      return same(sigmaNm, start.sigmaNm) && same(voltage, start.voltage * challenge.ratio);
    default:
      throw new RangeError(`unknown challenge type ${challenge.type}`);
  }
}

export function challengesDone(chapter, setting) {
  const start = startSetting(chapter);
  return chapter.explore.challenges
    .filter((challenge) => isDone(challenge, setting, start))
    .map((challenge) => challenge.id);
}
