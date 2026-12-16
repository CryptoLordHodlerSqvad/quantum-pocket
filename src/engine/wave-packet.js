import { logGamma } from './special-functions.js';

/**
 * Systems in which a circular wave packet can be built. Atomic units, hbar = 1.
 */
export const PACKET_SYSTEMS = Object.freeze(['hydrogen', 'oscillator']);

const TWO_PI = 2 * Math.PI;

function assertInteger(value, min, name) {
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`${name} must be an integer >= ${min}, got ${value}`);
  }
}

function lr(k) {
  return -(logGamma(2 * k + 1) + (2 * k + 1) * Math.log(k / 2)) / 2;
}

function ls(p) {
  return Math.log(Math.PI) / 2 + logGamma((p + 1) / 2) - logGamma(p / 2 + 1);
}

/**
 * Overlap of the radial and polar parts of the hydrogen circular states n and m (n, m >= 1).
 * @param {number} n
 * @param {number} m
 * @returns {number}
 */
export function hydrogenCircularOverlap(n, m) {
  assertInteger(n, 1, 'n');
  assertInteger(m, 1, 'm');
  const radial = lr(n) + lr(m) + logGamma(n + m + 1) - (n + m + 1) * Math.log(1 / n + 1 / m);
  const polar = ls(n + m - 1) - (ls(2 * n - 1) + ls(2 * m - 1)) / 2;
  return Math.exp(radial) * Math.exp(polar);
}

/**
 * Overlap of the circular states n and m of the two-dimensional isotropic oscillator (n, m >= 0).
 * @param {number} n
 * @param {number} m
 * @returns {number}
 */
export function oscillatorCircularOverlap(n, m) {
  assertInteger(n, 0, 'n');
  assertInteger(m, 0, 'm');
  return Math.exp(logGamma((n + m) / 2 + 1) - (logGamma(n + 1) + logGamma(m + 1)) / 2);
}

/**
 * Real amplitudes c_n of the packet on the levels n0 - halfWidth .. n0 + halfWidth, normalised so that sum c_n^2 = 1.
 * @param {{ n0: number, sigma: number, halfWidth: number }} packet
 * @returns {ReadonlyArray<Readonly<{ n: number, c: number }>>}
 */
export function packetAmplitudes({ n0, sigma, halfWidth }) {
  if (!Number.isInteger(n0) || !Number.isInteger(halfWidth) || halfWidth < 0 || n0 - halfWidth < 1) {
    throw new RangeError(`packet needs integer n0 and halfWidth >= 0 with n0 - halfWidth >= 1, got ${n0}, ${halfWidth}`);
  }
  if (!(Number.isFinite(sigma) && sigma > 0)) {
    throw new RangeError(`sigma must be finite and > 0, got ${sigma}`);
  }
  const levels = [];
  for (let n = n0 - halfWidth; n <= n0 + halfWidth; n += 1) {
    levels.push({ n, w: Math.exp(-((n - n0) ** 2) / (4 * sigma * sigma)) });
  }
  const norm = Math.sqrt(levels.reduce((sum, { w }) => sum + w * w, 0));
  return Object.freeze(levels.map(({ n, w }) => Object.freeze({ n, c: w / norm })));
}

const MODELS = Object.freeze({
  hydrogen: Object.freeze({
    energy: (n) => -1 / (2 * n * n),
    angular: (n) => n - 1,
    overlap: hydrogenCircularOverlap,
    period: (n0) => TWO_PI * n0 ** 3,
  }),
  oscillator: Object.freeze({
    energy: (n) => n,
    angular: (n) => n,
    overlap: oscillatorCircularOverlap,
    period: () => TWO_PI,
  }),
});

function modelOf(system) {
  if (!PACKET_SYSTEMS.includes(system)) {
    throw new RangeError(`system must be one of ${PACKET_SYSTEMS.join(', ')}, got ${system}`);
  }
  return MODELS[system];
}

/**
 * Classical period of the circular orbit of level n0, in atomic units.
 * @param {'hydrogen' | 'oscillator'} system
 * @param {number} n0
 * @returns {number}
 */
export function classicalPeriod(system, n0) {
  return modelOf(system).period(n0);
}

/**
 * Probability per radian of finding the packet at angle phi after `turns` periods of its centre level.
 * @param {'hydrogen' | 'oscillator'} system
 * @param {{ n0: number, sigma: number, halfWidth: number }} packet
 * @param {number} turns finite and >= 0
 * @param {number} phi radians, finite
 * @returns {number}
 */
export function angularDensity(system, packet, turns, phi) {
  const model = modelOf(system);
  if (!(Number.isFinite(turns) && turns >= 0)) throw new RangeError(`turns must be finite and >= 0, got ${turns}`);
  if (!Number.isFinite(phi)) throw new RangeError(`phi must be finite, got ${phi}`);
  const states = packetAmplitudes(packet);
  const time = turns * classicalPeriod(system, packet.n0);
  let sum = 0;
  for (const a of states) {
    for (const b of states) {
      const phase = (model.angular(a.n) - model.angular(b.n)) * phi - (model.energy(a.n) - model.energy(b.n)) * time;
      sum += a.c * b.c * model.overlap(a.n, b.n) * Math.cos(phase);
    }
  }
  return sum / TWO_PI;
}
