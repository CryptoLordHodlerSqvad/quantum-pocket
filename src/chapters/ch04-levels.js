import { energyEv, vacuumWavelengthNm, HYDROGEN } from '../engine/hydrogen.js';
import { orbitRadiusPm } from '../engine/bohr.js';

export const LADDER_MIN_TOP = 6;

const GROUND_ENERGY_EV = energyEv(1, HYDROGEN);

/** Levels 1 to max(upper, LADDER_MIN_TOP); height 0 at the ground level, towards 1 at zero energy. */
export function ladderLevels(upper) {
  const top = Math.max(upper, LADDER_MIN_TOP);
  return Array.from({ length: top }, (_, index) => {
    const n = index + 1;
    const energy = energyEv(n, HYDROGEN);
    return { n, energy, height: 1 - energy / GROUND_ENERGY_EV };
  });
}

/** The jump from level upper to level lower: energy in eV and vacuum wavelength in nm. */
export function jumpOf(upper, lower) {
  return {
    upper,
    lower,
    energy: energyEv(upper, HYDROGEN) - energyEv(lower, HYDROGEN),
    nm: vacuumWavelengthNm(upper, lower, HYDROGEN),
  };
}

/** Bohr orbits n = 1 to upper; r is the radius relative to the orbit upper. */
export function orbitRadii(upper) {
  const outer = orbitRadiusPm(upper, HYDROGEN);
  return Array.from({ length: upper }, (_, index) => {
    const n = index + 1;
    const pm = orbitRadiusPm(n, HYDROGEN);
    return { n, pm, r: pm / outer };
  });
}

/** Picker state after a tap on line n: a new line opens its ladder, the same line toggles ladder and orbits. */
export function nextDrawing(picked, n) {
  if (picked.line !== n) return { line: n, drawing: 'ladder' };
  return { line: n, drawing: picked.drawing === 'ladder' ? 'orbits' : 'ladder' };
}
