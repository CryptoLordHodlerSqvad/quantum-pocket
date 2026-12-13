import { collisionDiameter, rutherfordPerSolidAngle } from '../engine/scattering.js';
import { DEG } from './ch03.js';

export function metalCharge(chapter, metalId) {
  const metal = chapter.explore.metals.find((m) => m.id === metalId);
  if (!metal) throw new RangeError(`unknown metal: ${metalId}`);
  return metal.Z;
}

export function flashes(chapter, metalId, energyMeV, angleDeg) {
  const e = chapter.experiment;
  return rutherfordPerSolidAngle(angleDeg * DEG, {
    atomsPerCm3: e.atomsPerCm3,
    thickness: e.thickness,
    collisionDiameter: collisionDiameter(e.alphaCharge, metalCharge(chapter, metalId), energyMeV),
  });
}

export function relativeFlashes(chapter, metalId, energyMeV, angleDeg) {
  const ref = chapter.explore.reference;
  const reference = flashes(chapter, ref.metal, chapter.explore.energy.start, ref.angle);
  return flashes(chapter, metalId, energyMeV, angleDeg) / reference;
}

const RULES = Object.freeze({
  beyondAngle: ({ angle }, challenge) => angle > challenge.angle,
  countRatio: ({ chapter, metal, energy, angle }, challenge) =>
    flashes(chapter, metal, energy, angle) >=
    challenge.ratio * flashes(chapter, metal, chapter.explore.energy.start, angle),
  angleRatio: ({ chapter, metal, energy, angle }, challenge) =>
    flashes(chapter, metal, energy, angle) <
    challenge.ratio * flashes(chapter, metal, energy, challenge.reference),
});

export function challengesDone(state) {
  return state.chapter.explore.challenges
    .filter((challenge) => RULES[challenge.type](state, challenge))
    .map((challenge) => challenge.id);
}
