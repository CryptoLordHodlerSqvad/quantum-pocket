function assertPositive(name, value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be finite and > 0, got ${value}`);
}

/**
 * Shortest time for an electron to collect its energy from a light wave: t = E / (I sigma).
 * This is the classical (wave) prediction for chapter 2, not the nature of the photoelectric effect.
 * Any coherent unit system works: J, W/m^2, m^2 give seconds; erg, erg/(s cm^2), cm^2 give seconds too.
 * @param {number} energy energy the electron leaves with, in energy units
 * @param {number} intensity intensity of the light the electron can use, in energy per time per area
 * @param {number} crossSection area the electron collects from
 * @returns {number} charging time in seconds
 */
export function chargingTime(energy, intensity, crossSection) {
  assertPositive('energy', energy);
  assertPositive('intensity', intensity);
  assertPositive('crossSection', crossSection);
  return energy / (intensity * crossSection);
}
