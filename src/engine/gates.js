function assertQubit(state, qubit) {
  if (!Number.isInteger(qubit) || qubit < 0 || qubit >= state.n) {
    throw new RangeError(`qubit must be an integer in 0..${state.n - 1}, got ${qubit}`);
  }
}

function swapAmp(amps, i, j) {
  const re = amps[2 * i];
  const im = amps[2 * i + 1];
  amps[2 * i] = amps[2 * j];
  amps[2 * i + 1] = amps[2 * j + 1];
  amps[2 * j] = re;
  amps[2 * j + 1] = im;
}

export function applySwap(state, a, b) {
  assertQubit(state, a);
  assertQubit(state, b);
  if (a === b) {
    throw new RangeError(`swap qubits must differ, got ${a}`);
  }
  const bitA = 1 << a;
  const bitB = 1 << b;
  const dim = 2 ** state.n;
  for (let i = 0; i < dim; i += 1) {
    if (Boolean(i & bitA) && !(i & bitB)) swapAmp(state.amps, i, i ^ bitA ^ bitB);
  }
  return state;
}

function assertBijection(dim, perm) {
  const seen = new Uint8Array(dim);
  for (let i = 0; i < dim; i += 1) {
    const p = perm(i);
    if (!Number.isInteger(p) || p < 0 || p >= dim || seen[p]) {
      throw new RangeError(`perm must be a bijection on 0..${dim - 1}, failed at ${i} -> ${p}`);
    }
    seen[p] = 1;
  }
}

export function applyPermutation(state, perm) {
  const dim = 2 ** state.n;
  assertBijection(dim, perm);
  const moved = new Float64Array(state.amps.length);
  for (let i = 0; i < dim; i += 1) {
    const p = perm(i);
    moved[2 * p] = state.amps[2 * i];
    moved[2 * p + 1] = state.amps[2 * i + 1];
  }
  state.amps.set(moved);
  return state;
}
