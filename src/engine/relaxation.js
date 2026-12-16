import { applyKraus } from './density.js';
import { gate } from './complex.js';

function assertPositive(name, value) {
  if (!(value > 0)) throw new RangeError(`${name} must be > 0, got ${value}`);
}

export function t2FromTphi(t1, tPhi) {
  assertPositive('t1', t1);
  assertPositive('tPhi', tPhi);
  return 1 / (1 / (2 * t1) + 1 / tPhi);
}

export function tPhiFromT2(t1, t2) {
  assertPositive('t1', t1);
  assertPositive('t2', t2);
  if (t2 > 2 * t1) {
    throw new RangeError(`t2 ${t2} exceeds the bound 2 * t1 = ${2 * t1}`);
  }
  if (t2 === 2 * t1) return Infinity;
  return 1 / (1 / t2 - 1 / (2 * t1));
}

export function amplitudeDampingKraus(gamma) {
  return [gate([1, 0, 0, Math.sqrt(1 - gamma)]), gate([0, Math.sqrt(gamma), 0, 0])];
}

export function dephasingKraus(lambda) {
  if (!(lambda >= 0 && lambda <= 1)) {
    throw new RangeError(`lambda must be in 0..1, got ${lambda}`);
  }
  const keep = Math.sqrt((1 + lambda) / 2);
  const flip = Math.sqrt((1 - lambda) / 2);
  return [gate([keep, 0, 0, keep]), gate([flip, 0, 0, -flip])];
}

export function rabiGate(omega, detuning, t) {
  if (![omega, detuning, t].every(Number.isFinite)) {
    throw new RangeError(`omega, detuning and t must be finite, got ${[omega, detuning, t]}`);
  }
  const rabi = Math.hypot(omega, detuning);
  if (rabi === 0) throw new RangeError('omega and detuning cannot both be 0');
  const c = Math.cos((rabi * t) / 2);
  const s = Math.sin((rabi * t) / 2);
  const zPart = (s * detuning) / rabi;
  const xPart = (s * omega) / rabi;
  return gate([c, 0, 0, c], [-zPart, -xPart, -xPart, zPart]);
}

export function relax(rho, qubit, t, { t1, t2 }) {
  const tPhi = tPhiFromT2(t1, t2);
  applyKraus(rho, amplitudeDampingKraus(1 - Math.exp(-t / t1)), qubit);
  return applyKraus(rho, dephasingKraus(Math.exp(-t / tPhi)), qubit);
}
