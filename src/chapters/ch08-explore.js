import { HYDROGEN, lengthUnitPm, radialNodes } from '../engine/hydrogen.js';

export const SLICE_FRACTION = 0.05;
export const NEAR_PM = 1;

const LENGTH_UNIT_PM = lengthUnitPm(HYDROGEN);

export function pointsFor(chapter, n) {
  const { min, max } = chapter.experiment.points;
  const { maxN } = chapter.explore.orbitals;
  return Math.round(min + ((max - min) * (n - 1)) / (maxN - 1));
}

export function shellRadii(n, l) {
  return Object.freeze(radialNodes(n, l).map((r) => r * LENGTH_UNIT_PM));
}

export function sliceHalf(n) {
  return SLICE_FRACTION * n * n;
}

export function slicePm(n) {
  return sliceHalf(n) * LENGTH_UNIT_PM;
}

export function shellCounts(positions, n, l) {
  const [node] = radialNodes(n, l);
  if (node === undefined) return { inside: 0, near: 0 };
  const band = NEAR_PM / LENGTH_UNIT_PM;
  let inside = 0;
  let near = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const r = Math.hypot(positions[i], positions[i + 1], positions[i + 2]);
    if (r < node) inside += 1;
    if (Math.abs(r - node) < band) near += 1;
  }
  return { inside, near };
}

export function challengeDone(challenge, { n, l }) {
  switch (challenge.type) {
    case 'orbital':
      return n === challenge.n && l === challenge.l;
    case 'radialNodes':
      return radialNodes(n, l).length === challenge.count;
    case 'minL':
      return l >= challenge.l;
    default:
      return false;
  }
}

export function challengesDone(chapter, orbital) {
  return chapter.explore.challenges
    .filter((challenge) => challengeDone(challenge, orbital))
    .map((challenge) => challenge.id);
}
