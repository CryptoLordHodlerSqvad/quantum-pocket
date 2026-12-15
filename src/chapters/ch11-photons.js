import { createCounts, detectPhotons, visibility } from '../engine/interferometer.js';
import { createStream } from '../engine/rng.js';

export const DEG = Math.PI / 180;

export function photonTotal(chapter) {
  const { run } = chapter.experiment;
  return run.steps * run.photonsPerStep;
}

export function stepX(chapter, k) {
  return k / chapter.experiment.run.stepsPerWavelength;
}

export function stepPhase(chapter, k) {
  return (2 * Math.PI * k) / chapter.experiment.run.stepsPerWavelength;
}

export function idealVisibility(chapter) {
  return visibility(chapter.experiment.phiDeg * DEG);
}

export function runPhotons(chapter, seed) {
  const { run, phiDeg } = chapter.experiment;
  const counts = createCounts();
  const stream = createStream(seed, 'physics');
  const marker = phiDeg * DEG;
  const photons = [];
  for (let i = 0; i < photonTotal(chapter); i += 1) {
    const step = Math.floor(i / run.photonsPerStep);
    const before = counts.d1;
    detectPhotons(counts, stepPhase(chapter, step), marker, 1, stream);
    const detector = counts.d1 > before ? 1 : 2;
    photons.push(Object.freeze({ step, detector }));
  }
  return Object.freeze(photons);
}

export function stepCounts(chapter, photons, count = photons.length) {
  if (count === 0) return Object.freeze([]);
  const last = photons[count - 1].step;
  const steps = Array.from({ length: last + 1 }, (_, k) => ({ step: k, x: stepX(chapter, k), d1: 0, d2: 0 }));
  for (let i = 0; i < count; i += 1) {
    const photon = photons[i];
    if (photon.detector === 1) steps[photon.step].d1 += 1;
    else steps[photon.step].d2 += 1;
  }
  return Object.freeze(steps.map((s) => Object.freeze(s)));
}

export function totals(photons, count = photons.length) {
  let d1 = 0;
  let d2 = 0;
  for (let i = 0; i < count; i += 1) {
    if (photons[i].detector === 1) d1 += 1;
    else d2 += 1;
  }
  return Object.freeze({ d1, d2 });
}

export function visibilityEstimate(chapter, steps) {
  let num = 0;
  let den = 0;
  for (const s of steps) {
    const c = Math.cos(stepPhase(chapter, s.step));
    const n = s.d1 + s.d2;
    num += (s.d1 - s.d2) * c;
    den += n * c * c;
  }
  if (den === 0) return null;
  const V = num / den;
  let variance = 0;
  for (const s of steps) {
    const c = Math.cos(stepPhase(chapter, s.step));
    const n = s.d1 + s.d2;
    variance += n * c * c * Math.max(0, 1 - V * V * c * c);
  }
  return Object.freeze({ V, error: Math.sqrt(variance) / den });
}

export function estimateAt(chapter, photons, count = photons.length) {
  return visibilityEstimate(chapter, stepCounts(chapter, photons, count));
}
