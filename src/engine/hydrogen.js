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

/**
 * Reduced mass divided by the electron mass, mu = 1 / (1 + 1 / (M / m_e)).
 * @param {number} nucleusToElectronMass M / m_e
 * @returns {number}
 */
export function reducedMassRatio(nucleusToElectronMass = PROTON_ELECTRON_MASS_RATIO) {
  return 1 / (1 + 1 / nucleusToElectronMass);
}

/**
 * Length unit a = a0 / (Z mu) in picometres.
 * @param {{ Z?: number, mu?: number }} [options]
 * @returns {number}
 */
export function lengthUnitPm({ Z = 1, mu = 1 } = {}) {
  return BOHR_RADIUS_PM / (Z * mu);
}

/**
 * Bound-state energy E_n in eV.
 * @param {number} n principal quantum number
 * @param {{ Z?: number, mu?: number }} [options]
 * @returns {number}
 */
export function energyEv(n, { Z = 1, mu = 1 } = {}) {
  return (-RYDBERG_ENERGY_EV * mu * Z * Z) / (n * n);
}

/**
 * Vacuum wavelength of the nUpper -> nLower line in nm; Infinity gives the series limit.
 * @param {number} nUpper
 * @param {number} nLower
 * @param {{ Z?: number, mu?: number }} [options]
 * @returns {number}
 */
export function wavelengthNm(nUpper, nLower, { Z = 1, mu = 1 } = {}) {
  const inverse = 1 / (nLower * nLower) - 1 / (nUpper * nUpper);
  return 1e9 / (RYDBERG_CONSTANT_PER_M * mu * Z * Z * inverse);
}

/**
 * Lines of the series ending on nLower whose vacuum wavelength lies in [minNm, maxNm], sorted by n.
 * @param {number} nLower lower level of the series
 * @param {number} minNm lower edge of the range in nm
 * @param {number} maxNm upper edge of the range in nm
 * @param {{ Z?: number, mu?: number }} [options]
 * @returns {{ n: number, nm: number }[]}
 */
export function linesInRange(nLower, minNm, maxNm, { Z = 1, mu = 1 } = {}) {
  const lines = [];
  for (let n = nLower + 1; ; n += 1) {
    const nm = wavelengthNm(n, nLower, { Z, mu });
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

/**
 * Normalized radial function R_nl(r), r in units of a, with the integral of R^2 r^2 equal to 1.
 * @param {number} n principal quantum number
 * @param {number} l orbital quantum number, 0 <= l < n
 * @param {number} r radius in units of a
 * @returns {number}
 */
export function radial(n, l, r) {
  assertQuantumNumbers(n, l);
  const rho = (2 * r) / n;
  const norm = Math.sqrt(((2 / n) ** 3 * factorial(n - l - 1)) / (2 * n * factorial(n + l)));
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

/**
 * Real hydrogenic orbital psi_nlm at (x, y, z), units of a; m indexes the real orbital.
 * @param {number} n principal quantum number
 * @param {number} l orbital quantum number
 * @param {number} m integer, |m| <= l
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {number}
 */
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

/**
 * Sorted radii (units of a) where R_nl changes sign for 0 < r < 4n^2 + 20.
 * @param {number} n
 * @param {number} l
 * @returns {number[]}
 */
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
