import {
  BOLTZMANN_CONSTANT,
  PLANCK_CONSTANT,
  SPEED_OF_LIGHT,
  WIEN_DISPLACEMENT_X,
} from './constants.js';

const THERMOPILE_K = 293.15;
const REFERENCE_K = 1273.15;

function assertPositive(...values) {
  for (const v of values) {
    if (!Number.isFinite(v) || v <= 0) {
      throw new RangeError(`expected a positive finite number, got ${v}`);
    }
  }
}

function reducedEnergy(nu, T) {
  assertPositive(nu, T);
  return (PLANCK_CONSTANT * nu) / (BOLTZMANN_CONSTANT * T);
}

function modeDensity(nu) {
  return (8 * Math.PI * PLANCK_CONSTANT * nu ** 3) / SPEED_OF_LIGHT ** 3;
}

export function planck(nu, T) {
  return modeDensity(nu) / Math.expm1(reducedEnergy(nu, T));
}

export function wien(nu, T) {
  return modeDensity(nu) * Math.exp(-reducedEnergy(nu, T));
}

export function rayleighJeans(nu, T) {
  assertPositive(nu, T);
  return (8 * Math.PI * nu * nu * BOLTZMANN_CONSTANT * T) / SPEED_OF_LIGHT ** 3;
}

export const LAWS = Object.freeze({ planck, wien, rayleighJeans });

export function frequencyOf(lambda) {
  assertPositive(lambda);
  return SPEED_OF_LIGHT / lambda;
}

export function perWavelength(law, lambda, T) {
  const nu = frequencyOf(lambda);
  return (law(nu, T) * nu) / lambda;
}

export function peakWavelength(T) {
  assertPositive(T);
  return (PLANCK_CONSTANT * SPEED_OF_LIGHT) / (BOLTZMANN_CONSTANT * WIEN_DISPLACEMENT_X * T);
}

export function netSignal(law, lambda, T, thermopile = THERMOPILE_K) {
  const nu = frequencyOf(lambda);
  return law(nu, T) - law(nu, thermopile);
}

export function signalRatio(
  law,
  lambda,
  T,
  { thermopile = THERMOPILE_K, reference = REFERENCE_K } = {},
) {
  return netSignal(law, lambda, T, thermopile) / netSignal(law, lambda, reference, thermopile);
}
