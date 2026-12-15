import { radial } from './hydrogen.js';
import { harmonicBound, realHarmonic } from './harmonics.js';

const SUBSTEPS = 4;
const TWO_PI = 2 * Math.PI;

function radialDensity(n, l, r) {
  const R = radial(n, l, r);
  return R * R * r * r;
}

function buildCdf(n, l, rMax, tableSize) {
  const step = rMax / tableSize / SUBSTEPS;
  const cdf = new Float64Array(tableSize + 1);
  let prev = radialDensity(n, l, 0);
  let acc = 0;
  let k = 0;
  for (let i = 0; i < tableSize; i += 1) {
    for (let j = 0; j < SUBSTEPS; j += 1) {
      k += 1;
      const next = radialDensity(n, l, k * step);
      acc += (step * (prev + next)) / 2;
      prev = next;
    }
    cdf[i + 1] = acc;
  }
  for (let i = 0; i <= tableSize; i += 1) cdf[i] /= acc;
  return cdf;
}

function radiusAt(cdf, interval, u) {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid] < u) lo = mid + 1;
    else hi = mid;
  }
  if (lo === 0) return 0;
  const below = cdf[lo - 1];
  const fraction = (u - below) / (cdf[lo] - below);
  return (lo - 1 + fraction) * interval;
}

function drawDirection(event, l, m) {
  const bound = harmonicBound(l);
  for (;;) {
    const cosTheta = 2 * event.next() - 1;
    const phi = TWO_PI * event.next();
    const threshold = event.next() * bound;
    const harmonic = realHarmonic(l, m, cosTheta, phi);
    if (threshold < harmonic * harmonic) return { cosTheta, phi, harmonic };
  }
}

export function createOrbitalSampler(n, l, m, { tableSize = 8192 } = {}) {
  const rMax = 4 * n * n + 30;
  const interval = rMax / tableSize;
  const cdf = buildCdf(n, l, rMax, tableSize);
  return Object.freeze({
    rMax,
    sample(event) {
      const r = radiusAt(cdf, interval, event.next());
      const { cosTheta, phi, harmonic } = drawDirection(event, l, m);
      const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
      const sign = radial(n, l, r) * harmonic >= 0 ? 1 : -1;
      return {
        x: r * sinTheta * Math.cos(phi),
        y: r * sinTheta * Math.sin(phi),
        z: r * cosTheta,
        sign,
      };
    },
  });
}
