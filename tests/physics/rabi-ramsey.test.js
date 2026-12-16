import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../../src/engine/statevector.js';
import { phase, rotationY } from '../../src/engine/complex.js';
import { densityFromState, applyUnitary, populations } from '../../src/engine/density.js';
import { rabiGate, relax, t2FromTphi } from '../../src/engine/relaxation.js';

const golden = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));
const EPS = 1e-12;
const HALF_PI = Math.PI / 2;

function ground() {
  return densityFromState(createState(1));
}

function rabiP1(omega, detuning, t) {
  const rho = ground();
  applyUnitary(rho, rabiGate(omega, detuning, t), 0);
  return populations(rho)[1];
}

function ramseyP1(detuning, t, decay) {
  const rho = ground();
  applyUnitary(rho, rotationY(HALF_PI), 0);
  applyUnitary(rho, phase(detuning * t), 0);
  if (decay) relax(rho, 0, t, decay);
  applyUnitary(rho, rotationY(HALF_PI), 0);
  return populations(rho)[1];
}

function sampleTimes(count, max) {
  return Array.from({ length: count }, (_, k) => (max * k) / (count - 1));
}

test('rabiGate population matches every golden rabi_excited case', () => {
  const { cases, tolerance } = golden.quantum_computer.rabi_excited;
  for (const c of cases) {
    assert.ok(Math.abs(rabiP1(c.omega, c.detuning, c.t) - c.value) <= tolerance.absolute);
  }
});

test('rabiGate population is (omega/Omega_R)^2 sin^2(Omega_R t/2) for omega 1.3, detuning 0.7', () => {
  const omega = 1.3;
  const detuning = 0.7;
  const rabi2 = omega * omega + detuning * detuning;
  for (const t of sampleTimes(20, 10)) {
    const expected = (omega * omega / rabi2) * Math.sin(Math.sqrt(rabi2) * t / 2) ** 2;
    assert.ok(Math.abs(rabiP1(omega, detuning, t) - expected) <= EPS);
  }
});

test('rabiGate throws RangeError for zero drive and detuning or non-finite input', () => {
  assert.throws(() => rabiGate(0, 0, 1), RangeError);
  assert.throws(() => rabiGate(1, Number.NaN, 1), RangeError);
  assert.throws(() => rabiGate(1, 0, Infinity), RangeError);
});

test('Ramsey without relaxation matches every golden ramsey_excited case', () => {
  const { cases, tolerance } = golden.quantum_computer.ramsey_excited;
  for (const c of cases) {
    assert.ok(Math.abs(ramseyP1(1, c.detuning_tau) - c.value) <= tolerance.absolute);
  }
});

test('Ramsey with relaxation matches every golden ramsey_decay case', () => {
  const { cases, tolerance } = golden.quantum_computer.ramsey_decay;
  for (const c of cases) {
    const decay = { t1: c.t1, t2: t2FromTphi(c.t1, c.t_phi) };
    assert.ok(Math.abs(ramseyP1(c.detuning, c.t, decay) - c.value) <= tolerance.absolute);
  }
});

test('Ramsey with relaxation matches (1 + e^(-t/T2) cos(detuning t)) / 2 for t1 2, t_phi 3', () => {
  const t1 = 2;
  const tPhi = 3;
  const detuning = 2;
  const t2 = t2FromTphi(t1, tPhi);
  for (const t of sampleTimes(20, 6)) {
    const expected = (1 + Math.exp(-t / t2) * Math.cos(detuning * t)) / 2;
    assert.ok(Math.abs(ramseyP1(detuning, t, { t1, t2 }) - expected) <= EPS);
  }
});

test('Ramsey relaxation throws RangeError when t2 exceeds 2 t1', () => {
  assert.throws(() => ramseyP1(1, 1, { t1: 1, t2: 3 }), RangeError);
});
