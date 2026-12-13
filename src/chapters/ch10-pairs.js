import { bellPair, measurePair } from '../engine/qubit2.js';
import { MIN_PAIRS_PER_SETTING, SETTINGS, chshEstimate, chshS, createTallies } from '../engine/bell.js';
import { createStream } from '../engine/rng.js';

export const DEG = Math.PI / 180;
export const FIRST_ROUND = MIN_PAIRS_PER_SETTING * SETTINGS.length;

export function radians(angles) {
  return Object.freeze(Object.fromEntries(Object.entries(angles).map(([k, v]) => [k, v * DEG])));
}

export function idealS(chapter) {
  return chshS(bellPair(), radians(chapter.experiment.angles));
}

export function runPairs(chapter, seed) {
  const state = bellPair();
  const angles = radians(chapter.experiment.angles);
  const stream = createStream(seed, 'physics');
  const pairs = [];
  for (let i = 0; i < chapter.experiment.run.pairs; i += 1) {
    const setting = i % SETTINGS.length;
    const [x, y] = SETTINGS[setting];
    const draws = stream.event(i);
    const r = measurePair(state, angles[x], angles[y], draws.next(), draws.next());
    pairs.push(Object.freeze({ setting, a: r.a, b: r.b }));
  }
  return Object.freeze(pairs);
}

function addPair(tallies, p) {
  const t = tallies[p.setting];
  t.pairs += 1;
  t.productSum += p.a * p.b;
  t.passA += p.a === 1 ? 1 : 0;
  t.passB += p.b === 1 ? 1 : 0;
}

export function tallyOf(pairs, count) {
  const tallies = createTallies();
  pairs.slice(0, count).forEach((p) => addPair(tallies, p));
  return tallies;
}

export function estimateAt(pairs, count) {
  return chshEstimate(tallyOf(pairs, count));
}

export function passShares(pairs, count) {
  if (count === 0) return null;
  const head = pairs.slice(0, count);
  return Object.freeze({
    left: head.filter((p) => p.a === 1).length / count,
    right: head.filter((p) => p.b === 1).length / count,
  });
}

function pointOf(pairs, estimate) {
  return Object.freeze({ pairs, S: estimate.S, error: estimate.error });
}

export function trace(chapter, pairs, count = pairs.length) {
  const tallies = createTallies();
  const points = [];
  for (let n = 1; n <= count; n += 1) {
    addPair(tallies, pairs[n - 1]);
    if (n >= FIRST_ROUND && n % SETTINGS.length === 0) {
      points.push(pointOf(n, chshEstimate(tallies)));
    }
  }
  return Object.freeze(points);
}

export function checkpointsOf(chapter, pairs, count = pairs.length) {
  return Object.freeze(
    chapter.experiment.run.checkpoints
      .filter((n) => n <= count)
      .map((n) => pointOf(n, estimateAt(pairs, n))),
  );
}

export function crackAt(chapter, pairs, count = pairs.length) {
  const hit = checkpointsOf(chapter, pairs, count).find((c) => c.S - c.error > chapter.experiment.wallS);
  return hit ? hit.pairs : null;
}
