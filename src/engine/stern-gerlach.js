/**
 * Classical expectation of the Stern-Gerlach trace at a single speed, never the nature of the experiment:
 * each atom carries a moment of one magneton at a random orientation, so cos(theta) is uniform in [-1, 1]
 * and the deflection fills a uniform band.
 */

const MAX_HITS = 10000000;

function assertPositive(values) {
  for (const [name, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite, got ${value}`);
    if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
  }
}

/**
 * Separation s = mu G L^2 / (m v^2) between the two extreme traces, in SI units.
 * @param {{ moment: number, gradient: number, length: number, mass: number, speed: number }} params
 *   moment in J/T, gradient in T/m, length in m, mass in kg, speed in m/s
 * @returns {number} metres
 */
export function traceSeparation({ moment, gradient, length, mass, speed }) {
  assertPositive({ moment, gradient, length, mass, speed });
  return (moment * gradient * length ** 2) / (mass * speed ** 2);
}

/**
 * Deflection of one atom from the centre of the band, (2u - 1) s / 2.
 * @param {number} u uniform in [0, 1), the draw that maps to cos(theta)
 * @param {number} separation from traceSeparation, > 0
 * @returns {number} same unit as the separation
 */
export function classicalBandOffset(u, separation) {
  if (!(u >= 0 && u < 1)) throw new RangeError(`u must be in [0, 1), got ${u}`);
  assertPositive({ separation });
  return ((2 * u - 1) * separation) / 2;
}

/**
 * Density of the uniform band at position z: 1 / s inside [-s/2, s/2], 0 outside.
 * @param {number} z offset from the centre, same unit as the separation
 * @param {number} separation from traceSeparation, > 0
 * @returns {number} per unit of the separation
 */
export function classicalBandDensity(z, separation) {
  assertPositive({ separation });
  return Math.abs(z) <= separation / 2 ? 1 / separation : 0;
}

/**
 * Offsets of count atoms in the uniform band; one draw per index i of the stream.
 * @param {{ at(i: number): number }} stream uniform draws in [0, 1)
 * @param {number} count integer in 0..10 000 000
 * @param {number} separation from traceSeparation, > 0
 * @returns {number[]} same unit as the separation
 */
export function classicalBandHits(stream, count, separation) {
  if (!Number.isInteger(count) || count < 0 || count > MAX_HITS) {
    throw new RangeError(`count must be an integer in 0..${MAX_HITS}, got ${count}`);
  }
  const hits = [];
  for (let i = 0; i < count; i += 1) {
    hits.push(classicalBandOffset(stream.at(i), separation));
  }
  return hits;
}
