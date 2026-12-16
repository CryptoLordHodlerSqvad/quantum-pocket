import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState, applyGate, applyControlled } from '../../src/engine/statevector.js';
import { H, X } from '../../src/engine/complex.js';
import { densityFromState, applyUnitary, populations, trace } from '../../src/engine/density.js';
import { t2FromTphi, tPhiFromT2, relax } from '../../src/engine/relaxation.js';

const golden = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));
const EPS = 1e-12;

function hadamardZero() {
  return densityFromState(applyGate(createState(1), H, 0));
}

function bellState() {
  return applyControlled(applyGate(createState(2), H, 0), X, 0, 1);
}

test('densityFromState of H|0> has all real entries 1/2', () => {
  const rho = hadamardZero();
  assert.equal(rho.n, 1);
  for (const v of rho.re) assert.ok(Math.abs(v - 0.5) < EPS);
  for (const v of rho.im) assert.ok(Math.abs(v) < EPS);
});

test('trace stays 1 after relax and after unitaries on both qubits of a Bell state', () => {
  const rho = densityFromState(bellState());
  applyUnitary(rho, X, 0);
  applyUnitary(rho, H, 1);
  relax(rho, 0, 0.7, { t1: 1.5, t2: 1.2 });
  relax(rho, 1, 0.3, { t1: 2, t2: 3 });
  assert.ok(Math.abs(trace(rho) - 1) < EPS);
});

test('t2FromTphi matches every golden t2_from_t1_tphi case', () => {
  const { cases, tolerance } = golden.quantum_computer.t2_from_t1_tphi;
  for (const c of cases) {
    assert.ok(Math.abs(t2FromTphi(c.t1, c.t_phi) - c.value) <= tolerance.absolute);
  }
});

test('tPhiFromT2 inverts t2FromTphi within 1e-9', () => {
  for (const tPhi of [0.5, 1, 4, 10]) {
    const t2 = t2FromTphi(1.3, tPhi);
    assert.ok(Math.abs(tPhiFromT2(1.3, t2) - tPhi) <= 1e-9);
  }
});

test('relax from |1> with t2 = 2 t1 matches golden t1_excited_population', () => {
  const { cases, tolerance } = golden.quantum_computer.t1_excited_population;
  for (const c of cases) {
    const rho = densityFromState(applyGate(createState(1), X, 0));
    relax(rho, 0, c.t, { t1: c.t1, t2: 2 * c.t1 });
    assert.ok(Math.abs(populations(rho)[1] - c.value) <= tolerance.absolute);
  }
});

test('relax on H|0> gives the analytic coherence and excited population', () => {
  const rho = hadamardZero();
  relax(rho, 0, 1, { t1: 2, t2: 1.5 });
  assert.ok(Math.abs(Math.hypot(rho.re[1], rho.im[1]) - 0.5 * Math.exp(-1 / 1.5)) < EPS);
  assert.ok(Math.abs(rho.re[3] - 0.5 * Math.exp(-1 / 2)) < EPS);
});

test('relax throws RangeError naming t2 when t2 > 2 t1', () => {
  const rho = hadamardZero();
  assert.throws(() => relax(rho, 0, 1, { t1: 1, t2: 2.5 }), (err) => {
    assert.ok(err instanceof RangeError);
    return err.message.includes('2.5');
  });
});

test('tPhiFromT2(1, 2) is Infinity', () => {
  assert.equal(tPhiFromT2(1, 2), Infinity);
});

test('relax on qubit 1 of |11> damps only that qubit', () => {
  const t = 1;
  const t1 = 2;
  const s = applyGate(applyGate(createState(2), X, 0), X, 1);
  const rho = densityFromState(s);
  relax(rho, 1, t, { t1, t2: 2 * t1 });
  const p = populations(rho);
  assert.ok(Math.abs(p[1] - (1 - Math.exp(-t / t1))) < EPS);
  assert.ok(Math.abs(p[3] - Math.exp(-t / t1)) < EPS);
});
