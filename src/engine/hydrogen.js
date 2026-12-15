import {
  BOHR_RADIUS_PM,
  PROTON_ELECTRON_MASS_RATIO,
  RYDBERG_CONSTANT_PER_M,
  RYDBERG_ENERGY_EV,
} from './constants.js';
import { factorial, laguerre } from './special-functions.js';
import { ORBITAL_KIND, realHarmonic } from './harmonics.js';

export { ORBITAL_KIND };

const NODE_GRID_STEP = 0.01;
const NODE_TOLERANCE = 1e-13;

export function reducedMassRatio(nucleusToElectronMass = PROTON_ELECTRON_MASS_RATIO) {
  return 1 / (1 + 1 / nucleusToElectronMass);
}

export const HYDROGEN = Object.freeze({ Z: 1, mu: reducedMassRatio(PROTON_ELECTRON_MASS_RATIO) });

export function lengthUnitPm({ Z = 1, mu = 1 } = {}) {
  return BOHR_RADIUS_PM / (Z * mu);
}

export function energyEv(n, { Z = 1, mu = 1 } = {}) {
  return (-RYDBERG_ENERGY_EV * mu * Z * Z) / (n * n);
}

export function vacuumWavelengthNm(nUpper, nLower, { Z = 1, mu = 1 } = {}) {
  const inverse = 1 / (nLower * nLower) - 1 / (nUpper * nUpper);
  return 1e9 / (RYDBERG_CONSTANT_PER_M * mu * Z * Z * inverse);
}

export function linesInRange(nLower, minNm, maxNm, { Z = 1, mu = 1 } = {}) {
  const limitNm = vacuumWavelengthNm(Infinity, nLower, { Z, mu });
  if (maxNm <= limitNm) return [];
  if (minNm <= limitNm) {
    throw new RangeError(
      `minNm must be above the series limit ${limitNm} nm, got ${minNm}: the series has infinitely many lines in the range`,
    );
  }
  const lines = [];
  for (let n = nLower + 1; ; n += 1) {
    const nm = vacuumWavelengthNm(n, nLower, { Z, mu });
    if (nm < minNm) break;
    if (nm <= maxNm) lines.push({ n, nm });
  }
  return lines;
}

function assertQuantumNumbers(n, l) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`n must be an integer >= 1, got ${n}`);
  }
  if (!Number.isInteger(l) || l < 0 || l >= n) {
    throw new RangeError(`l must be an integer in 0..${n - 1}, got ${l}`);
  }
}

export function radial(n, l, r) {
  assertQuantumNumbers(n, l);
  const rho = (2 * r) / n;
  const norm = Math.sqrt(((2 / n) ** 3 * factorial(n - l - 1)) / (2 * n * factorial(n + l)));
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

export function groundProbabilityBeyond(x) {
  if (!Number.isFinite(x) || x < 0) {
    throw new RangeError(`x must be a finite number >= 0, got ${x}`);
  }
  return Math.exp(-2 * x) * (1 + 2 * x + 2 * x * x);
}

export function psi(n, l, m, x, y, z) {
  const r = Math.sqrt(x * x + y * y + z * z);
  const cosTheta = r === 0 ? 1 : z / r;
  const phi = r === 0 ? 0 : Math.atan2(y, x);
  return radial(n, l, r) * realHarmonic(l, m, cosTheta, phi);
}

function bisect(f, lo, hi) {
  let a = lo;
  let b = hi;
  let fa = f(a);
  while (b - a > NODE_TOLERANCE) {
    const mid = (a + b) / 2;
    const fm = f(mid);
    if (fa * fm <= 0) {
      b = mid;
    } else {
      a = mid;
      fa = fm;
    }
  }
  return (a + b) / 2;
}

export function radialNodes(n, l) {
  assertQuantumNumbers(n, l);
  const f = (r) => radial(n, l, r);
  const steps = Math.round((4 * n * n + 20) / NODE_GRID_STEP);
  const nodes = [];
  let last = 0;
  let lastSign = Math.sign(f(last));
  for (let i = 1; i <= steps; i += 1) {
    const r = i * NODE_GRID_STEP;
    const sign = Math.sign(f(r));
    if (sign === 0) continue;
    if (lastSign !== 0 && sign !== lastSign) nodes.push(bisect(f, last, r));
    last = r;
    lastSign = sign;
  }
  return nodes;
}
