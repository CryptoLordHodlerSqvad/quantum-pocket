/** Photon-number distribution of one gate with exactly one photon: p[0] = 0, p[1] = 1. */
export const SINGLE_PHOTON = Object.freeze([0, 1]);

function assertEfficiency(efficiency) {
  if (!(efficiency > 0 && efficiency <= 1)) throw new RangeError(`efficiency must be in (0, 1], got ${efficiency}`);
}

function assertPhotonNumber(photonNumber) {
  if (!photonNumber.every((p) => Number.isFinite(p) && p >= 0)) {
    throw new RangeError('every photon-number probability must be finite and >= 0');
  }
}

function assertCount(count) {
  if (!Number.isInteger(count) || count < 0) throw new RangeError(`count must be a non-negative integer, got ${count}`);
}

function assertMean(mean) {
  if (!(Number.isFinite(mean) && mean > 0)) throw new RangeError(`mean must be finite and > 0, got ${mean}`);
}

function assertNMax(nMax) {
  if (!Number.isInteger(nMax) || nMax < 1) throw new RangeError(`nMax must be a positive integer, got ${nMax}`);
}

/** Poisson photon-number distribution with the given mean, p[n] for n = 0..nMax (frozen array). */
export function poissonPhotonNumber(mean, nMax) {
  assertMean(mean);
  assertNMax(nMax);
  const p = [Math.exp(-mean)];
  for (let n = 1; n <= nMax; n += 1) p.push((p[n - 1] * mean) / n);
  return Object.freeze(p);
}

/** Thermal (Bose-Einstein) photon-number distribution with the given mean, p[n] for n = 0..nMax (frozen array). */
export function thermalPhotonNumber(mean, nMax) {
  assertMean(mean);
  assertNMax(nMax);
  const ratio = mean / (1 + mean);
  const p = [1 / (1 + mean)];
  for (let n = 1; n <= nMax; n += 1) p.push(p[n - 1] * ratio);
  return Object.freeze(p);
}

function assertHerald(herald) {
  if (!(Number.isFinite(herald) && herald >= 0 && herald <= 1)) {
    throw new RangeError(`herald must be in [0, 1], got ${herald}`);
  }
}

/**
 * Heralded light: a herald photon present with probability herald, plus an independent Poisson number of
 * mean photons from other atoms, p[n] for n = 0..nMax (frozen array).
 */
export function heraldedPhotonNumber(herald, mean, nMax) {
  assertHerald(herald);
  const q = poissonPhotonNumber(mean, nMax);
  const p = [(1 - herald) * q[0]];
  for (let n = 1; n <= nMax; n += 1) p.push((1 - herald) * q[n] + herald * q[n - 1]);
  return Object.freeze(p);
}

/**
 * Exact gate probabilities behind one 50/50 beam splitter with efficiency eta: P_t = P_r and P_c, and
 * alpha = P_c / (P_t P_r), which is null when no photon reaches T.
 */
export function gateProbabilities(photonNumber, efficiency) {
  assertPhotonNumber(photonNumber);
  assertEfficiency(efficiency);
  const q = 1 - efficiency / 2;
  const z = 1 - efficiency;
  let transmitted = 0;
  let coincidence = 0;
  photonNumber.forEach((p, n) => {
    transmitted += p * (1 - q ** n);
    coincidence += p * (1 - 2 * q ** n + z ** n);
  });
  const alpha = transmitted === 0 ? null : coincidence / (transmitted * transmitted);
  return Object.freeze({ transmitted, reflected: transmitted, coincidence, alpha });
}

/** Gate tallies: gates opened, gates with a click on T, on R, and on both. */
export function createGateCounts() {
  return { gates: 0, transmitted: 0, reflected: 0, coincidences: 0 };
}

function photonCount(photonNumber, e) {
  let sum = 0;
  for (let n = 0; n < photonNumber.length; n += 1) {
    sum += photonNumber[n];
    if (sum > e) return n;
  }
  return photonNumber.length - 1;
}

function gateClicks(n, efficiency, draws) {
  const clicks = { transmitted: false, reflected: false };
  for (let k = 0; k < n; k += 1) {
    const u = draws.next();
    if (u < efficiency / 2) clicks.transmitted = true;
    else if (u < efficiency) clicks.reflected = true;
  }
  return clicks;
}

/** Runs count more gates; gate i draws its photon number and detections from stream.event(i). */
export function measureGates(counts, photonNumber, efficiency, count, stream) {
  assertPhotonNumber(photonNumber);
  assertEfficiency(efficiency);
  assertCount(count);
  for (let j = 0; j < count; j += 1) {
    const draws = stream.event(counts.gates);
    const clicks = gateClicks(photonCount(photonNumber, draws.next()), efficiency, draws);
    counts.gates += 1;
    if (clicks.transmitted) counts.transmitted += 1;
    if (clicks.reflected) counts.reflected += 1;
    if (clicks.transmitted && clicks.reflected) counts.coincidences += 1;
  }
  return counts;
}

/** Estimate of alpha = N_c N_gates / (N_t N_r) from the tallies, null while T or R has no click. */
export function alphaEstimate(counts) {
  if (counts.transmitted === 0 || counts.reflected === 0) return null;
  return (counts.coincidences * counts.gates) / (counts.transmitted * counts.reflected);
}
