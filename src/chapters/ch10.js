import { FIRST_ROUND, checkpointsOf, idealS, runPairs } from './ch10-pairs.js';
import {
  isSingleChannel,
  singleCurve,
  singleDomain,
  singleJudge,
  singlePoints,
} from './ch10-single.js';

const TICK_RATIO = 4;
const isSingle = (chapter) => isSingleChannel(chapter.experiment);

export function xOf(pairs) {
  return Math.log2(pairs);
}

export function pairTicks(chapter) {
  const ticks = [];
  for (let pairs = FIRST_ROUND; pairs <= chapter.experiment.run.pairs; pairs *= TICK_RATIO) {
    ticks.push(pairs);
  }
  return Object.freeze(ticks);
}

export function curve(chapter, formula, xs = [xOf(FIRST_ROUND), xOf(chapter.experiment.run.pairs)]) {
  if (formula === 'local') {
    return xs.map((x) => ({ x, y: chapter.experiment.wallS }));
  }
  if (formula === 'quantum') {
    const ideal = idealS(chapter);
    return xs.map((x) => ({ x, y: ideal }));
  }
  return [];
}

export function judge(chapter, estimate, formula) {
  const { S, error } = estimate;
  const { wallS } = chapter.experiment;
  const { sigmas } = chapter.experiment.run;
  const target = formula === 'quantum' ? idealS(chapter) : wallS;
  let holds = false;
  if (formula === 'local') holds = S - sigmas * error <= wallS;
  if (formula === 'quantum') holds = Math.abs(S - target) <= sigmas * error;
  return { holds, worst: { S, error, sigmas: Math.abs(S - target) / error } };
}

export function points(chapter, seed) {
  return Object.freeze(
    checkpointsOf(chapter, runPairs(chapter, seed)).map((p) =>
      Object.freeze({ x: xOf(p.pairs), y: p.S, sigma: p.error }),
    ),
  );
}

export function answer(chapter, estimate) {
  return { value: estimate.S, error: estimate.error, params: {} };
}

export function total(chapter) {
  return chapter.experiment.run.pairs;
}

export const kind = Object.freeze({
  total: (chapter) =>
    isSingle(chapter) ? 2 * chapter.experiment.singleChannel.pairsPerAngle : total(chapter),
  points: (chapter, seed) => (isSingle(chapter) ? singlePoints(chapter, seed) : points(chapter, seed)),
  curve: (chapter, formula, xs) =>
    isSingle(chapter) ? singleCurve(chapter, formula, xs) : curve(chapter, formula, xs),
  judge: (chapter, estimate, formula) =>
    isSingle(chapter) ? singleJudge(chapter, estimate, formula) : judge(chapter, estimate, formula),
  domain: (chapter) =>
    isSingle(chapter) ? singleDomain(chapter) : [xOf(FIRST_ROUND), xOf(chapter.experiment.run.pairs)],
  range: (chapter) =>
    isSingle(chapter)
      ? [...chapter.experiment.singleChannel.rangeDelta]
      : [...chapter.experiment.run.rangeS],
  thumbKeys: Object.freeze({ x: 'ch10.thumbX', y: 'ch10.thumbY' }),
});
