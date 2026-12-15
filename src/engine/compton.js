import { BOHR_RADIUS_PM, ELECTRON_MASS, PLANCK_CONSTANT, SPEED_OF_LIGHT } from './constants.js';

const MOLIERE = Object.freeze([
  { weight: 0.1, rate: 6.0 },
  { weight: 0.55, rate: 1.2 },
  { weight: 0.35, rate: 0.3 },
]);

const THOMAS_FERMI_LENGTH = 0.5 * (3 * Math.PI / 4) ** (2 / 3);

function assertFinite(...values) {
  for (const v of values) {
    if (!Number.isFinite(v)) throw new RangeError(`expected a finite number, got ${v}`);
  }
}

function assertPositive(name, value) {
  assertFinite(value);
  if (value <= 0) throw new RangeError(`${name} must be > 0, got ${value}`);
}

function assertAtomicNumber(atomicNumber) {
  assertFinite(atomicNumber);
  if (atomicNumber < 1) throw new RangeError(`atomicNumber must be >= 1, got ${atomicNumber}`);
}

/**
 * Compton wavelength h / (m c) in metres: the scale of the shift (Compton 1923).
 * @param {number} [mass] particle mass in kilograms, the electron by default
 * @returns {number}
 */
export function comptonWavelength(mass = ELECTRON_MASS) {
  assertPositive('mass', mass);
  return PLANCK_CONSTANT / (mass * SPEED_OF_LIGHT);
}

/**
 * Compton shift (h / m c)(1 - cos theta) in metres, for a photon scattered by angle theta.
 * A mass of a whole atom gives a shift too small to see.
 * @param {number} angle scattering angle in radians
 * @param {number} [mass] scatterer mass in kilograms, the electron by default
 * @returns {number}
 */
export function comptonShift(angle, mass = ELECTRON_MASS) {
  assertFinite(angle);
  return comptonWavelength(mass) * (1 - Math.cos(angle));
}

/**
 * Wavelength of the scattered photon in metres.
 * @param {number} wavelength incident wavelength in metres
 * @param {number} angle scattering angle in radians
 * @param {number} [mass] scatterer mass in kilograms, the electron by default
 * @returns {number}
 */
export function scatteredWavelength(wavelength, angle, mass = ELECTRON_MASS) {
  assertPositive('wavelength', wavelength);
  return wavelength + comptonShift(angle, mass);
}

/**
 * Thomas-Fermi atomic form factor f / Z of a neutral atom, from 0 to 1 (Moliere's fit).
 * @param {number} momentumTransfer scattering vector modulus q in 1/m, zero or more
 * @param {number} atomicNumber atomic number Z, one or more
 * @returns {number}
 */
export function thomasFermiFormFactor(momentumTransfer, atomicNumber) {
  assertFinite(momentumTransfer);
  if (momentumTransfer < 0) throw new RangeError(`momentumTransfer must be >= 0, got ${momentumTransfer}`);
  assertAtomicNumber(atomicNumber);
  const screening = THOMAS_FERMI_LENGTH * BOHR_RADIUS_PM * 1e-12 * atomicNumber ** (-1 / 3);
  const x = (momentumTransfer * screening) ** 2;
  let sum = 0;
  for (const { weight, rate } of MOLIERE) {
    sum += (weight * rate * rate) / (rate * rate + x);
  }
  return sum;
}

/**
 * Fraction of the scattered X-ray intensity in the unshifted (coherent) line: f^2 over
 * f^2 + Z(1 - (f/Z)^2), with f the Thomas-Fermi form factor of the target.
 * @param {number} wavelength incident wavelength in metres
 * @param {number} angle scattering angle in radians
 * @param {number} atomicNumber atomic number Z of the target
 * @returns {number} from 0 to 1
 */
export function unshiftedFraction(wavelength, angle, atomicNumber) {
  assertPositive('wavelength', wavelength);
  assertFinite(angle);
  const q = Math.abs((4 * Math.PI * Math.sin(angle / 2)) / wavelength);
  const F = thomasFermiFormFactor(q, atomicNumber);
  const Z = atomicNumber;
  return (Z * F * F) / (Z * F * F + 1 - F * F);
}
