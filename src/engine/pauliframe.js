// A Pauli frame stores an error relative to the noiseless Clifford circuit as bit vectors x and z (Gottesman-Knill).

const BITS = Object.freeze({ I: [0, 0], X: [1, 0], Y: [1, 1], Z: [0, 1] });

function assertQubit(frame, qubit) {
  if (!Number.isInteger(qubit) || qubit < 0 || qubit >= frame.n) {
    throw new RangeError(`qubit must be an integer in 0..${frame.n - 1}, got ${qubit}`);
  }
}

function assertDistinct(c, t) {
  if (c === t) throw new RangeError(`control and target must differ, got ${c}`);
}

export function createFrame(n) {
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`n must be a positive integer, got ${n}`);
  }
  return { n, x: new Uint8Array(n), z: new Uint8Array(n) };
}

export function injectPauli(frame, qubit, pauli) {
  assertQubit(frame, qubit);
  if (!Object.hasOwn(BITS, pauli)) {
    throw new RangeError(`pauli must be one of I, X, Y, Z, got ${pauli}`);
  }
  const [dx, dz] = BITS[pauli];
  frame.x[qubit] ^= dx;
  frame.z[qubit] ^= dz;
  return frame;
}

export function applyH(frame, q) {
  assertQubit(frame, q);
  [frame.x[q], frame.z[q]] = [frame.z[q], frame.x[q]];
  return frame;
}

export function applyS(frame, q) {
  assertQubit(frame, q);
  frame.z[q] ^= frame.x[q];
  return frame;
}

export function applyCnot(frame, c, t) {
  assertQubit(frame, c);
  assertQubit(frame, t);
  assertDistinct(c, t);
  frame.x[t] ^= frame.x[c];
  frame.z[c] ^= frame.z[t];
  return frame;
}

export function applyCz(frame, a, b) {
  assertQubit(frame, a);
  assertQubit(frame, b);
  assertDistinct(a, b);
  frame.z[a] ^= frame.x[b];
  frame.z[b] ^= frame.x[a];
  return frame;
}

export function measureFlipZ(frame, q) {
  assertQubit(frame, q);
  return frame.x[q];
}

export function measureFlipX(frame, q) {
  assertQubit(frame, q);
  return frame.z[q];
}

export function resetQubit(frame, q) {
  assertQubit(frame, q);
  frame.x[q] = 0;
  frame.z[q] = 0;
  return frame;
}

function symbolOf(x, z) {
  return Object.keys(BITS).find((key) => BITS[key][0] === x && BITS[key][1] === z);
}

export function frameToPauli(frame) {
  let text = '';
  for (let k = 0; k < frame.n; k += 1) text += symbolOf(frame.x[k], frame.z[k]);
  return text;
}
