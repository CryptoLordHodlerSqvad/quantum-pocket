// Stabilizer layouts for the repetition and rotated surface codes: data qubits 0..nData-1, one ancilla per check.

function assertOddDistance(name, d) {
  if (!Number.isInteger(d) || d < 3 || d % 2 === 0) {
    throw new RangeError(`${name} distance must be an odd integer >= 3, got ${d}`);
  }
}

export function repetitionCode(d) {
  assertOddDistance('repetition', d);
  const checks = Array.from({ length: d - 1 }, (_, k) => ({
    type: 'Z',
    ancilla: d + k,
    data: [k, k + 1],
  }));
  return { name: 'repetition', d, nData: d, nQubits: d + checks.length, checks, logicalZ: [0] };
}

function inRange(v, d) {
  return v >= 0 && v < d;
}

function plaquetteData(r, c, d) {
  return [
    [r, c],
    [r, c + 1],
    [r + 1, c],
    [r + 1, c + 1],
  ]
    .filter(([y, x]) => inRange(y, d) && inRange(x, d))
    .map(([y, x]) => y * d + x);
}

function plaquetteType(r, c) {
  return ((r + c) % 2 + 2) % 2 === 0 ? 'Z' : 'X';
}

function keepPlaquette(type, r, c, size, d) {
  if (size === 4) return true;
  if (size !== 2) return false;
  if (type === 'Z') return c === -1 || c === d - 1;
  return r === -1 || r === d - 1;
}

function candidatePlaquettes(d) {
  const found = [];
  for (let r = -1; r < d; r += 1) {
    for (let c = -1; c < d; c += 1) {
      const type = plaquetteType(r, c);
      const data = plaquetteData(r, c, d);
      if (keepPlaquette(type, r, c, data.length, d)) found.push({ type, data });
    }
  }
  return found;
}

export function surfaceCode(d) {
  assertOddDistance('surface', d);
  const nData = d * d;
  const checks = candidatePlaquettes(d).map((check, k) => ({ ...check, ancilla: nData + k }));
  const logicalZ = Array.from({ length: d }, (_, c) => c);
  return { name: 'surface', d, nData, nQubits: nData + checks.length, checks, logicalZ };
}
