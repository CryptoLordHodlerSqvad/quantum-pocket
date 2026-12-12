/**
 * Proton range in dry air near sea level, from the NIST PSTAR table (chapter 9).
 * Kinetic energies in MeV, ranges in g/cm^2 in the table and in cm in the result.
 */

export const AIR_DENSITY_G_PER_CM3 = 1.20479e-3;

/**
 * NIST PSTAR, Air, Dry (near sea level), CSDA range (physics.nist.gov/PhysRefData/Star/Text/PSTAR.html).
 */
export const PROTON_CSDA_AIR = Object.freeze(
  [
    [0.1, 1.842e-4],
    [0.15, 2.554e-4],
    [0.2, 3.349e-4],
    [0.25, 4.244e-4],
    [0.3, 5.241e-4],
    [0.35, 6.34e-4],
    [0.4, 7.538e-4],
    [0.5, 1.021e-3],
    [0.6, 1.324e-3],
    [0.8, 2.032e-3],
    [1, 2.867e-3],
    [2, 8.792e-3],
    [5, 4.173e-2],
  ].map((row) => Object.freeze(row)),
);

const MIN_KINETIC = PROTON_CSDA_AIR[0][0];
const MAX_KINETIC = PROTON_CSDA_AIR[PROTON_CSDA_AIR.length - 1][0];

function assertPositiveFinite(value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`expected a finite value > 0, got ${value}`);
}

function segmentIndex(kinetic) {
  let i = 0;
  while (PROTON_CSDA_AIR[i + 1][0] < kinetic) i += 1;
  return i;
}

/**
 * CSDA range of a proton in air, log-log interpolated in the PSTAR table.
 * @param {number} kinetic kinetic energy in MeV, between 0.1 and 5
 * @returns {number | null} range in cm, or null outside the table
 */
export function protonRangeAirCm(kinetic) {
  assertPositiveFinite(kinetic);
  if (kinetic < MIN_KINETIC || kinetic > MAX_KINETIC) return null;
  const i = segmentIndex(kinetic);
  const [x0, y0] = PROTON_CSDA_AIR[i];
  const [x1, y1] = PROTON_CSDA_AIR[i + 1];
  const t = Math.log(kinetic / x0) / Math.log(x1 / x0);
  const rangeGPerCm2 = Math.exp(Math.log(y0) + t * (Math.log(y1) - Math.log(y0)));
  return rangeGPerCm2 / AIR_DENSITY_G_PER_CM3;
}
