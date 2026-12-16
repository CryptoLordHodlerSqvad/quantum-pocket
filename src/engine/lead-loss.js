import { ELECTRON_REST_ENERGY_MEV } from './cloud-chamber.js';

/** PDG, lead: density in g/cm^3 (Atomic and nuclear properties, 2024). */
export const LEAD_DENSITY_G_PER_CM3 = 11.35;
/** PDG, lead: radiation length X0 in g/cm^2. */
export const LEAD_RADIATION_LENGTH_G_PER_CM2 = 6.37;
/** PDG, lead: minimum ionisation in MeV cm^2/g. */
export const LEAD_MIN_IONIZATION_MEV_CM2_PER_G = 1.122;
/** Lead radiation length X0 in cm, X0 (g/cm^2) divided by the density. */
export const LEAD_RADIATION_LENGTH_CM = LEAD_RADIATION_LENGTH_G_PER_CM2 / LEAD_DENSITY_G_PER_CM3;
/** Lead ionisation loss a in MeV/cm, minimum ionisation times the density. */
export const LEAD_IONIZATION_MEV_PER_CM = LEAD_MIN_IONIZATION_MEV_CM2_PER_G * LEAD_DENSITY_G_PER_CM3;

const IONIZATION_TIMES_RADIATION_LENGTH_MEV = LEAD_IONIZATION_MEV_PER_CM * LEAD_RADIATION_LENGTH_CM;

/**
 * Mean total energy of an electron after crossing lead, from dE/dx = -a - E/X0.
 * The solution is (E0 + a X0) exp(-t/X0) - a X0; the electron stops at the rest energy.
 * @param {number} totalEnergyMeV total energy in MeV, at least the electron rest energy
 * @param {number} thicknessCm lead thickness in cm, 0 or more
 * @returns {number} total energy in MeV after the plate
 */
export function electronEnergyAfterLeadMeV(totalEnergyMeV, thicknessCm) {
  if (!Number.isFinite(totalEnergyMeV) || totalEnergyMeV < ELECTRON_REST_ENERGY_MEV) {
    throw new RangeError(`expected a total energy >= ${ELECTRON_REST_ENERGY_MEV} MeV, got ${totalEnergyMeV}`);
  }
  if (!Number.isFinite(thicknessCm) || thicknessCm < 0) {
    throw new RangeError(`expected a thickness >= 0 cm, got ${thicknessCm}`);
  }
  const decayed = (totalEnergyMeV + IONIZATION_TIMES_RADIATION_LENGTH_MEV) * Math.exp(-thicknessCm / LEAD_RADIATION_LENGTH_CM);
  return Math.max(ELECTRON_REST_ENERGY_MEV, decayed - IONIZATION_TIMES_RADIATION_LENGTH_MEV);
}
