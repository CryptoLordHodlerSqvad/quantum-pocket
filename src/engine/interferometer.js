import { abs2, add, complex, conj, mul, phase, H } from './complex.js';
import { applyControlled, applyGate, createState, measure, probability, reducedDensityMatrix } from './statevector.js';
import { basisRotation, copyState } from './qubit.js';

const PATH = 0;
const POLARIZATION = 1;

function assertAngle(name, x) {
  if (!Number.isFinite(x)) throw new RangeError(`${name} must be finite, got ${x}`);
}

function assertCount(count) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`count must be a non-negative integer, got ${count}`);
}

function amp(state, i) {
  return complex(state.amps[2 * i], state.amps[2 * i + 1]);
}

function normalized(a, b) {
  const norm = Math.sqrt(abs2(a) + abs2(b));
  return [a, b].map((z) => complex(z.re / norm, z.im / norm));
}

function armsState(marker) {
  assertAngle('marker', marker);
  const state = createState(2);
  applyGate(state, H, PATH);
  return applyControlled(state, basisRotation(marker), PATH, POLARIZATION);
}

/** Two-arm state after the phase in arm b and the second splitter; the path 0 output is D1. */
export function machZehnder(phaseShift, marker) {
  assertAngle('phaseShift', phaseShift);
  const state = armsState(marker);
  applyGate(state, phase(phaseShift), PATH);
  return applyGate(state, H, PATH);
}

/** Probability that the photon reaches detector D1 (path 0) for a phase in arm b and a marker angle. */
export function detectorProbability(phaseShift, marker) {
  return probability(machZehnder(phaseShift, marker), PATH, 0);
}

/** Fringe visibility V = 2 |rho01| of the path qubit, equal to |cos marker| for a pure marker. */
export function visibility(marker) {
  const rho = reducedDensityMatrix(armsState(marker), PATH);
  return 2 * Math.hypot(rho.re[1], rho.im[1]);
}

/** Which-path distinguishability D = sqrt(1 - |<chi_a|chi_b>|^2) of the polarization states of the two arms. */
export function distinguishability(marker) {
  const state = armsState(marker);
  const [chiA0, chiA1] = normalized(amp(state, 0), amp(state, 2));
  const [chiB0, chiB1] = normalized(amp(state, 1), amp(state, 3));
  const overlap = add(mul(conj(chiA0), chiB0), mul(conj(chiA1), chiB1));
  return Math.sqrt(Math.max(0, 1 - abs2(overlap)));
}

/** Probability of guessing the path right with the best measurement of the marker: L = (1 + D) / 2. */
export function likelihood(marker) {
  return (1 + distinguishability(marker)) / 2;
}

/** Click counts: photons detected in total, and how many reached D1 and D2. */
export function createCounts() {
  return { photons: 0, d1: 0, d2: 0 };
}

/** Sends count photons one at a time; photon i draws from stream.event(i). Each photon adds one click to D1 or D2. */
export function detectPhotons(counts, phaseShift, marker, count, stream) {
  assertCount(count);
  const base = machZehnder(phaseShift, marker);
  for (let j = 0; j < count; j += 1) {
    const outcome = measure(copyState(base), PATH, stream.event(counts.photons).next());
    if (outcome === 0) counts.d1 += 1;
    else counts.d2 += 1;
    counts.photons += 1;
  }
  return counts;
}
