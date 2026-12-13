import { createState, applyGate } from '../engine/statevector.js';
import { basisRotation, passProbability } from '../engine/qubit.js';

export const MAX_MAGNETS = 3;

export function polarizerAngle(chapter, id) {
  const magnet = chapter.explore.magnets.find((m) => m.id === id);
  if (!magnet) throw new RangeError(`unknown magnet ${id}`);
  return (magnet.angle * Math.PI) / 360;
}

export function startMagnets(chapter) {
  return [chapter.explore.magnets[0].id];
}

export function addMagnet(magnets, id) {
  return magnets.length >= MAX_MAGNETS ? magnets : [...magnets, id];
}

export function removeMagnet(magnets) {
  return magnets.length <= 1 ? magnets : magnets.slice(0, -1);
}

export function upState(theta) {
  const state = createState(1);
  applyGate(state, basisRotation(theta), 0);
  return state;
}

function unpolarisedPlus(theta) {
  const fromUp = passProbability(upState(0), 0, theta);
  const fromDown = passProbability(upState(Math.PI / 2), 0, theta);
  return (fromUp + fromDown) / 2;
}

export function chainSplits(chapter, magnets) {
  const splits = magnets.map((id, k) => {
    const theta = polarizerAngle(chapter, id);
    const plus =
      k === 0
        ? unpolarisedPlus(theta)
        : passProbability(upState(polarizerAngle(chapter, magnets[k - 1])), 0, theta);
    return Object.freeze({ id, plus, minus: 1 - plus });
  });
  return Object.freeze(splits);
}

function sameRow(a, b) {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

export function challengesDone(chapter, magnets) {
  return chapter.explore.challenges
    .filter((challenge) => {
      if (challenge.type !== 'sequence') {
        throw new RangeError(`unknown challenge type ${challenge.type}`);
      }
      return sameRow(challenge.magnets, magnets);
    })
    .map((challenge) => challenge.id);
}
