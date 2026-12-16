import { bellPair, correlation } from '../engine/qubit2.js';
import { freedmanDelta, singleChannelPassBoth } from '../engine/polarizers.js';
import { createStream } from '../engine/rng.js';
import { DEG } from './ch10-pairs.js';

const single = (chapter) => chapter.experiment.singleChannel;

export function isSingleChannel(experiment) {
  return experiment.singleChannel !== undefined;
}

export function passBothRatio(chapter, angleDeg) {
  const { visibility, polarizers } = single(chapter);
  const e = correlation(bellPair(), 0, angleDeg * DEG);
  return singleChannelPassBoth(visibility * e, polarizers[0], polarizers[1]);
}

export function exactDelta(chapter) {
  const { nearDeg, farDeg } = single(chapter);
  return freedmanDelta(passBothRatio(chapter, nearDeg), passBothRatio(chapter, farDeg));
}

function cumulativePasses(stream, offset, ratio, count) {
  const passes = [];
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    if (stream.event(offset + i).next() < ratio) total += 1;
    passes.push(total);
  }
  return Object.freeze(passes);
}

export function singleCounts(chapter, seed) {
  const { nearDeg, farDeg, pairsPerAngle } = single(chapter);
  const stream = createStream(seed, 'physics');
  return Object.freeze({
    near: cumulativePasses(stream, 0, passBothRatio(chapter, nearDeg), pairsPerAngle),
    far: cumulativePasses(stream, pairsPerAngle, passBothRatio(chapter, farDeg), pairsPerAngle),
  });
}

export function singlePoints(chapter, seed) {
  const { checkpoints } = single(chapter);
  const { near, far } = singleCounts(chapter, seed);
  return Object.freeze(
    checkpoints.map((n) => {
      const p = near[n - 1] / n;
      const q = far[n - 1] / n;
      return Object.freeze({
        x: Math.log2(n),
        y: freedmanDelta(p, q),
        sigma: Math.sqrt((p * (1 - p) + q * (1 - q)) / n),
      });
    }),
  );
}

export function singleCurve(chapter, formula, xs) {
  if (formula === 'local') {
    return xs.map((x) => ({ x, y: 0 }));
  }
  if (formula === 'quantum') {
    const delta = exactDelta(chapter);
    return xs.map((x) => ({ x, y: delta }));
  }
  return [];
}

export function singleJudge(chapter, points, formula) {
  const { y: delta, sigma: error } = points.at(-1);
  const target = formula === 'quantum' ? exactDelta(chapter) : 0;
  const { sigmas } = single(chapter);
  let holds = false;
  if (formula === 'local') holds = delta - sigmas * error <= 0;
  if (formula === 'quantum') holds = Math.abs(delta - target) <= sigmas * error;
  return { holds, worst: { delta, error, sigmas: Math.abs(delta - target) / error } };
}

export function singleDomain(chapter) {
  const { checkpoints } = single(chapter);
  return [Math.log2(checkpoints[0]), Math.log2(checkpoints.at(-1))];
}
