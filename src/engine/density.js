const MIN_DENSITY_QUBITS = 1;
const MAX_DENSITY_QUBITS = 2;

function assertQubit(n, qubit) {
  if (!Number.isInteger(qubit) || qubit < 0 || qubit >= n) {
    throw new RangeError(`qubit must be an integer in 0..${n - 1}, got ${qubit}`);
  }
}

function zeroMatrix(d) {
  return { re: new Float64Array(d * d), im: new Float64Array(d * d) };
}

export function densityFromState(state) {
  const { n, amps } = state;
  if (!Number.isInteger(n) || n < MIN_DENSITY_QUBITS || n > MAX_DENSITY_QUBITS) {
    throw new RangeError(`density matrix needs 1 or 2 qubits, got ${n}`);
  }
  const d = 2 ** n;
  const rho = { n, ...zeroMatrix(d) };
  for (let i = 0; i < d; i += 1) {
    for (let j = 0; j < d; j += 1) {
      const ar = amps[2 * i];
      const ai = amps[2 * i + 1];
      const br = amps[2 * j];
      const bi = amps[2 * j + 1];
      rho.re[i * d + j] = ar * br + ai * bi;
      rho.im[i * d + j] = ai * br - ar * bi;
    }
  }
  return rho;
}

function embed(gate, qubit, d) {
  const m = zeroMatrix(d);
  const bit = 1 << qubit;
  for (let i = 0; i < d; i += 1) {
    for (let j = 0; j < d; j += 1) {
      if (((i ^ j) & ~bit) !== 0) continue;
      const k = 2 * ((i >> qubit) & 1) + ((j >> qubit) & 1);
      m.re[i * d + j] = gate.re[k];
      m.im[i * d + j] = gate.im[k];
    }
  }
  return m;
}

function multiply(a, b, d) {
  const c = zeroMatrix(d);
  for (let i = 0; i < d; i += 1) {
    for (let k = 0; k < d; k += 1) {
      const ar = a.re[i * d + k];
      const ai = a.im[i * d + k];
      for (let j = 0; j < d; j += 1) {
        const br = b.re[k * d + j];
        const bi = b.im[k * d + j];
        c.re[i * d + j] += ar * br - ai * bi;
        c.im[i * d + j] += ar * bi + ai * br;
      }
    }
  }
  return c;
}

function dagger(m, d) {
  const t = zeroMatrix(d);
  for (let i = 0; i < d; i += 1) {
    for (let j = 0; j < d; j += 1) {
      t.re[j * d + i] = m.re[i * d + j];
      t.im[j * d + i] = -m.im[i * d + j];
    }
  }
  return t;
}

function addInto(acc, m) {
  for (let k = 0; k < acc.re.length; k += 1) {
    acc.re[k] += m.re[k];
    acc.im[k] += m.im[k];
  }
}

export function applyKraus(rho, ops, qubit) {
  assertQubit(rho.n, qubit);
  const d = 2 ** rho.n;
  const sum = zeroMatrix(d);
  for (const op of ops) {
    const e = embed(op, qubit, d);
    addInto(sum, multiply(multiply(e, rho, d), dagger(e, d), d));
  }
  rho.re.set(sum.re);
  rho.im.set(sum.im);
  return rho;
}

export function applyUnitary(rho, gate, qubit) {
  return applyKraus(rho, [gate], qubit);
}

export function populations(rho) {
  const d = 2 ** rho.n;
  const out = new Float64Array(d);
  for (let i = 0; i < d; i += 1) out[i] = rho.re[i * d + i];
  return out;
}

export function trace(rho) {
  return populations(rho).reduce((sum, p) => sum + p, 0);
}
