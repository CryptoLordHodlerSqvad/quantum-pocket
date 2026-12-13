import { chshS } from '../engine/bell.js';
import { passProbability } from '../engine/qubit.js';
import { bellPair, jointProbabilities } from '../engine/qubit2.js';
import { DEG, radians } from './ch10-pairs.js';

export { snap } from './ch07-explore.js';

const EPSILON = 1e-9;

export function startSetting(chapter) {
  return Object.freeze({ a: chapter.explore.angles.start.a, b: chapter.explore.angles.start.b });
}

export function settingAngles(chapter, { a, b }) {
  const { secondDeg } = chapter.explore.angles;
  return Object.freeze({ a, aPrime: a + secondDeg, b, bPrime: b + secondDeg });
}

export function readout(chapter, setting) {
  const state = bellPair();
  const p = jointProbabilities(state, setting.a * DEG, setting.b * DEG);
  return Object.freeze({
    S: chshS(state, radians(settingAngles(chapter, setting))),
    same: p.passPass + p.blockBlock,
    left: passProbability(state, 0, setting.a * DEG),
    right: passProbability(state, 1, setting.b * DEG),
  });
}

function movedSides(chapter, setting) {
  const start = startSetting(chapter);
  return Object.freeze({ a: setting.a !== start.a, b: setting.b !== start.b });
}

function isDone(challenge, r, moved) {
  switch (challenge.type) {
    case 'correlation':
      return r.same >= challenge.correlation - EPSILON;
    case 'singleSide':
      return (
        moved.a !== moved.b &&
        Math.abs(r.left - challenge.probability) <= EPSILON &&
        Math.abs(r.right - challenge.probability) <= EPSILON
      );
    case 'sBeyond':
      return Math.abs(r.S) > challenge.threshold + EPSILON;
    default:
      throw new RangeError(`unknown challenge type ${challenge.type}`);
  }
}

export function challengesDone(chapter, setting) {
  const r = readout(chapter, setting);
  const moved = movedSides(chapter, setting);
  return chapter.explore.challenges
    .filter((challenge) => isDone(challenge, r, moved))
    .map((challenge) => challenge.id);
}
